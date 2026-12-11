"""Servidor del Studio en FastAPI.

Espejo fiel de `flet-box-ui-server/server.js` (el servidor Node): mismas
rutas, mismos archivos en disco (`projects/`, `components/`, `templates/`)
y mismas reglas de limpieza de datos, para que Studio pueda hablar con
cualquiera de los dos indistintamente.

Sirve la SPA de flet-box-UI y la API del marketplace/plantillas/estado.
Pensado para correr en PythonAnywhere (ver README.md) o con uvicorn en
local: `uvicorn app:app --port 8787` desde esta carpeta.
"""
import base64
import json
import mimetypes
import os
import random
import re
import shutil
import subprocess
import tempfile
import threading
import time
import unicodedata
from pathlib import Path

from fastapi import Body, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, PlainTextResponse

HERE = Path(__file__).resolve().parent
# Local dev layout: the server sits next to the app folder
# (web UI widget/flet-box-ui-server-py + web UI widget/flet-box-UI).
# Deployed from inside the repo (flet-box-UI/flet-box-ui-server-py), the app
# root is the parent folder instead. Pick the first candidate that actually
# contains an index.html; FLETBOX_APP_ROOT overrides both.
def _app_root() -> Path:
    env = os.environ.get("FLETBOX_APP_ROOT")
    if env:
        return Path(env).resolve()
    for candidate in (HERE.parent / "flet-box-UI", HERE.parent, HERE.parent.parent):
        if (candidate / "index.html").exists():
            return candidate.resolve()
    return HERE.parent.resolve()

APP_ROOT = _app_root()
PROJECTS_ROOT = HERE / "projects"
COMPONENTS_ROOT = HERE / "components"
COMPONENT_INDEX = COMPONENTS_ROOT / "index.json"
TEMPLATES_ROOT = HERE / "templates"
TEMPLATE_INDEX = TEMPLATES_ROOT / "index.json"
FRAMEWORK_ROOT = Path(os.environ.get("FLETBOX_FRAMEWORK_ROOT") or (HERE / ".." / ".." / "framework" / "flet-box")).resolve()
SEEDS_FILE = HERE / "seeds.json"

write_lock = threading.Lock()
component_lock = threading.Lock()

API_DOCS = [
    ("GET", "/api/health", "Estado del servidor y rutas en disco"),
    ("GET", "/api/state", "Lee todos los proyectos serializados"),
    ("PUT", "/api/state", "Guarda proyectos, screens y código modular"),
    ("POST", "/api/export-scaffold", "Prepara la estructura de proyecto oficial de FletBox CLI"),
    ("GET", "/api/components", "Lista los componentes publicados con su código"),
    ("POST", "/api/components", "Publica un componente del Studio"),
    ("POST", "/api/components/:id/copy", "Cuenta una copia del componente"),
    ("GET", "/api/components/:id", "Lee un componente y su código"),
    ("DELETE", "/api/components/:id", "Elimina un componente publicado"),
    ("GET", "/api/templates", "Lista las plantillas de pantalla completa con su código"),
    ("POST", "/api/templates", "Publica una plantilla de pantalla completa"),
    ("POST", "/api/templates/:id/copy", "Cuenta una aplicación de la plantilla"),
    ("GET", "/api/templates/:id", "Lee una plantilla y su código"),
    ("DELETE", "/api/templates/:id", "Elimina una plantilla publicada"),
    ("GET", "/*", "Sirve la SPA (con fallback a index.html)"),
    ("GET", "/docs", "Esta página"),
]


# ---------------------------------------------------------------- helpers
def safe_id(value) -> str:
    return re.sub(r"[^a-zA-Z0-9_-]", "_", str(value or "")) or "sin-id"


def slug(value) -> str:
    text = unicodedata.normalize("NFD", str(value or ""))
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return text or "screen"


def safe_export_name(value) -> str:
    text = unicodedata.normalize("NFD", str(value or "mi-app"))
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"[^a-z0-9._-]+", "-", text.lower()).strip("-")
    return text[:60] or "mi-app"


def js_number(value, fallback=0):
    """Mirror JS `Number(x) || fallback` (NaN and 0 both fall back)."""
    try:
        n = float(value)
    except (TypeError, ValueError):
        return fallback
    if n != n or n == 0:  # NaN or 0 are falsy in JS `||` chains
        return fallback
    return n


def read_json(path: Path, fallback):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return fallback


def write_json(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def is_object(value) -> bool:
    return isinstance(value, dict)


# ------------------------------------------------------------ data cleaning
def clean_node(node):
    if not is_object(node):
        return None
    cleaned = {
        "id": str(node.get("id") or ""),
        "name": str(node.get("name") or "Widget"),
        "type": str(node.get("type") or node.get("name") or "Widget"),
    }
    if node.get("componentId"):
        cleaned["componentId"] = str(node["componentId"])
    if is_object(node.get("componentProps")):
        cleaned["componentProps"] = node["componentProps"]
    cleaned["icon"] = str(node.get("icon") or "widgets")
    cleaned["family"] = str(node.get("family") or "")
    cleaned["props"] = node["props"] if is_object(node.get("props")) else {}
    children = node.get("children")
    cleaned["children"] = [c for c in (clean_node(c) for c in children) if c] if isinstance(children, list) else []
    return cleaned


def clean_drawer(drawer):
    if not is_object(drawer):
        return None
    items = drawer.get("items")
    cleaned_items = []
    if isinstance(items, list):
        for item in items:
            entry = {
                "icon": str((item or {}).get("icon") or "circle"),
                "label": str((item or {}).get("label") or "Item"),
                "route": str(item["route"]) if item and item.get("route") else None,
            }
            if item and item.get("screenId"):
                entry["screenId"] = str(item["screenId"])
            cleaned_items.append(entry)
    return {
        "position": str(drawer.get("position") or "left"),
        "width": js_number(drawer.get("width"), 280),
        "blur": bool(drawer.get("blur")),
        "blurIntensity": js_number(drawer.get("blurIntensity"), 0),
        "items": cleaned_items,
    }


def clean_screen(screen):
    screen = screen if is_object(screen) else {}
    chrome = screen.get("chrome") if is_object(screen.get("chrome")) else {}
    canvas = screen.get("canvas")
    cleaned = {
        "id": str(screen.get("id") or ""),
        "name": str(screen.get("name") or "Screen"),
        "selected": screen.get("selected"),
        "layout": screen["layout"] if is_object(screen.get("layout")) else {},
        "canvas": [c for c in (clean_node(c) for c in canvas) if c] if isinstance(canvas, list) else [],
        "chrome": {
            "showAppBar": bool(chrome.get("showAppBar")),
            "showBottomNav": bool(chrome.get("showBottomNav")),
            "showFab": bool(chrome.get("showFab")),
            "showDrawer": bool(chrome.get("showDrawer")),
            "fab": clean_node(chrome.get("fab")),
            "bottomNav": clean_node(chrome.get("bottomNav")),
            "drawer": clean_drawer(chrome.get("drawer")),
        },
        "code": screen["code"] if isinstance(screen.get("code"), str) else "",
    }
    if isinstance(screen.get("codeOverride"), str):
        cleaned["codeOverride"] = screen["codeOverride"]
    return cleaned


def clean_project(project):
    project = project if is_object(project) else {}
    source_screens = project.get("screens") if isinstance(project.get("screens"), list) else []
    legacy_bottom_nav = None
    chrome_in = project.get("chrome") if is_object(project.get("chrome")) else {}
    if chrome_in.get("bottomNav"):
        legacy_bottom_nav = chrome_in["bottomNav"]
    else:
        for s in source_screens:
            if is_object(s) and is_object(s.get("chrome")) and s["chrome"].get("bottomNav"):
                legacy_bottom_nav = s["chrome"]["bottomNav"]
                break
    screens = [clean_screen(s) for s in source_screens]
    components = []
    for component in (project.get("components") if isinstance(project.get("components"), list) else [])[:200]:
        component = component if is_object(component) else {}
        entry = {
            "id": str(component.get("id") or ""),
            "sourceId": str(component["sourceId"]) if component.get("sourceId") else None,
            "name": str(component.get("name") or "Componente")[:120],
            "description": str(component.get("description") or "")[:500],
            "icon": str(component.get("icon") or "widgets")[:80],
            "tree": clean_node(component.get("tree")),
            "createdAt": js_number(component.get("createdAt"), 0),
        }
        if entry["id"] and entry["tree"]:
            components.append(entry)

    icon_source = ""
    if is_object(project.get("appIcon")):
        icon_source = str(project["appIcon"].get("source") or "")
    app_icon = None
    if re.fullmatch(r"data:image/webp;base64,[A-Za-z0-9+/=]+", icon_source or "") and len(icon_source) <= 450_000:
        app_icon = {"source": icon_source}

    datasets = []
    for dataset in (project.get("datasets") if isinstance(project.get("datasets"), list) else [])[:50]:
        dataset = dataset if is_object(dataset) else {}
        entry = {
            "name": str(dataset.get("name") or "")[:80],
            "keys": [str(k)[:80] for k in (dataset.get("keys") if isinstance(dataset.get("keys"), list) else [])[:100]],
            "rows": (dataset.get("rows") if isinstance(dataset.get("rows"), list) else [])[:5000],
        }
        if entry["name"]:
            datasets.append(entry)

    export_settings = None
    if is_object(project.get("exportSettings")):
        export_settings = {
            key: str(project["exportSettings"].get(key) or "")[:180]
            for key in ["appName", "developer", "domain", "repository", "repositoryOwner", "repositoryName", "version"]
        }

    cleaned = {
        "id": str(project.get("id") or ""),
        "name": str(project.get("name") or "Proyecto"),
        "activeScreen": str(project.get("activeScreen") or (screens[0]["id"] if screens else "")),
        "components": components,
        "chrome": {
            "appBar": clean_node(chrome_in.get("appBar")),
            "bottomNav": clean_node(legacy_bottom_nav),
            "drawer": clean_drawer(chrome_in.get("drawer")),
        },
    }
    if app_icon:
        cleaned["appIcon"] = app_icon
    if export_settings:
        cleaned["exportSettings"] = export_settings
    if datasets:
        cleaned["datasets"] = datasets
    cleaned["screens"] = screens
    return cleaned


# --------------------------------------------------------------- state store
def write_state(state) -> None:
    state = state if is_object(state) else {}
    projects = [clean_project(p) for p in (state.get("projects") if isinstance(state.get("projects"), list) else [])]
    PROJECTS_ROOT.mkdir(parents=True, exist_ok=True)

    keep_projects = {safe_id(p["id"]) for p in projects}
    if PROJECTS_ROOT.exists():
        for entry in PROJECTS_ROOT.iterdir():
            if entry.is_dir() and entry.name not in keep_projects:
                shutil.rmtree(entry, ignore_errors=True)

    write_json(PROJECTS_ROOT / "index.json", {
        "activeProject": str(state.get("activeProject") or (projects[0]["id"] if projects else "")),
        "projects": [{"id": p["id"], "name": p["name"]} for p in projects],
    })

    for project in projects:
        directory = PROJECTS_ROOT / safe_id(project["id"])
        screens_dir = directory / "screens"
        screens_dir.mkdir(parents=True, exist_ok=True)
        write_json(directory / "project.json", project)
        keep_screens = set()
        for screen in project["screens"]:
            file_name = f'{safe_id(screen["id"])}-{slug(screen["name"])}.js'
            keep_screens.add(file_name)
            (screens_dir / file_name).write_text(f'{screen["code"] or "// Sin código generado"}\n', encoding="utf-8")
        if screens_dir.exists():
            for file in screens_dir.iterdir():
                if file.is_file() and file.name not in keep_screens:
                    file.unlink(missing_ok=True)


def read_state() -> dict:
    index = read_json(PROJECTS_ROOT / "index.json", None)
    if is_object(index) and isinstance(index.get("projects"), list):
        ids = [item.get("id") for item in index["projects"] if is_object(item)]
    elif PROJECTS_ROOT.exists():
        ids = [entry.name for entry in PROJECTS_ROOT.iterdir() if entry.is_dir()]
    else:
        ids = []
    projects = []
    for pid in ids:
        project = read_json(PROJECTS_ROOT / safe_id(pid) / "project.json", None)
        if project:
            projects.append(clean_project(project))
    active = ""
    if is_object(index) and index.get("activeProject"):
        active = str(index["activeProject"])
    if not active and projects:
        active = projects[0]["id"]
    return {"activeProject": active, "projects": projects}


# ------------------------------------------------------------- scaffold export
def collect_scaffold_files(root: Path):
    output = []

    def walk(directory: Path, relative: str = ""):
        for entry in sorted(directory.iterdir(), key=lambda e: e.name):
            file_path = f"{relative}{entry.name}" if not relative else f"{relative}/{entry.name}"
            if entry.is_dir():
                walk(entry, file_path)
                continue
            if file_path.startswith("src/"):
                keep = file_path == "src/database/themes.js" or file_path.startswith("src/assets/fonts/")
                if not keep:
                    continue
            if file_path == "src/app.js" or file_path.startswith("src/screens") or file_path.startswith("src/components"):
                continue
            raw = entry.read_bytes()
            binary = bool(re.search(r"\.(png|woff2?)$", file_path, re.I))
            output.append({
                "path": file_path,
                "encoding": "base64" if binary else "utf8",
                "content": base64.b64encode(raw).decode("ascii") if binary else raw.decode("utf-8", errors="replace"),
            })

    walk(root)
    return output


def create_export_scaffold(payload: dict) -> dict:
    name = re.sub(r"[\r\n]+", " ", str(payload.get("appName") or "Mi aplicación")).strip()[:100]
    slug_name = safe_export_name(name)
    repo = str(payload.get("repository") or "").strip()
    if repo and not re.fullmatch(r"[\w.-]+/[\w.-]+", repo, re.ASCII):
        raise ValueError("Repositorio OTA inválido.")
    version = str(payload.get("version") or "1.0.0")
    if not re.fullmatch(r"\d+\.\d+\.\d+(?:-[\w.-]+)?", version, re.ASCII):
        raise ValueError("La versión debe tener formato semántico, por ejemplo 1.0.0.")

    temp_root = Path(tempfile.mkdtemp(prefix="fletbox-export-"))
    try:
        node = shutil.which("node")
        if not node:
            raise RuntimeError("Node.js no está disponible en el servidor para generar el scaffold.")
        args = [str(FRAMEWORK_ROOT / "bin" / "cli.js"), "create", slug_name, "--blank"]
        if repo:
            args += ["--repo", repo]
        proc = subprocess.run([node, *args], cwd=str(temp_root), timeout=120, capture_output=True, text=True)
        if proc.returncode != 0:
            detail = (proc.stderr or proc.stdout or "").strip()
            raise RuntimeError(detail[-500:] if detail else f"flet-box create terminó con código {proc.returncode}")
        project_root = temp_root / slug_name
        files = collect_scaffold_files(project_root)

        def find_entry(path):
            return next((f for f in files if f["path"] == path and f["encoding"] == "utf8"), None)

        def replace_text(path, transform):
            entry = find_entry(path)
            if entry:
                entry["content"] = transform(entry["content"])

        def set_json(path, transform):
            replace_text(path, lambda content: json.dumps(transform(json.loads(content)), ensure_ascii=False, indent=2) + "\n")

        def set_package(value):
            scripts = dict(value.get("scripts") or {})
            scripts.update({"dev": "flet-box run-spa", "start": "flet-box run-spa"})
            out = {**value, "name": slug_name, "version": version or "1.0.0", "author": payload.get("developer") or value.get("author"), "scripts": scripts}
            if repo:
                out["repository"] = {"type": "git", "url": "https://github.com/" + repo + ".git"}
            return out

        set_json("package.json", set_package)
        set_json("manifest.json", lambda v: {**v, "name": name, "short_name": name[:12]})
        set_json("capacitor.config.json", lambda v: {**v, "appName": name})

        domain = str(payload.get("domain") or "")
        custom_host = ""
        if domain:
            host = re.sub(r"^https?://", "", domain.strip()).rstrip("/")
            if host and re.fullmatch(r"[a-z0-9.-]+(?::\d+)?", host, re.I):
                custom_host = host
                files.append({"path": "CNAME", "encoding": "utf8", "content": host + "\n"})
            else:
                raise ValueError("Dominio inválido.")
        if custom_host:
            set_json("fletbox.config.json", lambda v: {**v, "update": {**(v.get("update") or {}), "url": "https://" + custom_host + "/"}})

        html_name = name.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
        replace_text("index.html", lambda c: c.replace(slug_name, html_name).replace('content="Your name"', 'content="' + re.sub(r'["<>]', "", str(payload.get("developer") or "")) + '"'))
        replace_text("run.sh", lambda c: '#!/bin/sh\nexec flet-box run-spa "$@"\n')

        def fix_readme(content):
            content = content.replace(slug_name, name)
            return re.sub(r"^# .*$", lambda m: "# " + name + "\n\n## Ejecutar desde el framework enlazado\n\nDesde la carpeta del framework ejecuta npm link; después, en esta carpeta, ejecuta npm link flet-box y flet-box run-spa.\n\nLa entrada principal es src/main.js: allí se configura AdaptiveScaffold y sus rutas. Cada lienzo se exporta a src/screens/.", content, count=1, flags=re.M)

        replace_text("README.md", fix_readme)
        replace_text(".github/workflows/build.yml", lambda c: c.replace(slug_name, name))
        replace_text(
            ".github/workflows/build.yml",
            lambda c: c.replace(
                "      - name: Upload Pages artifact",
                "      - name: Copy custom domain to artifact\n        run: if [ -f CNAME ]; then cp CNAME www/CNAME; fi\n\n      - name: Upload Pages artifact",
            ),
        )
        return {"files": files, "appName": name, "slug": slug_name}
    finally:
        shutil.rmtree(temp_root, ignore_errors=True)


# ------------------------------------------------------- components & templates
def component_meta(item: dict) -> dict:
    return {k: v for k, v in item.items() if k != "code"}


def write_component_index(items) -> None:
    write_json(COMPONENT_INDEX, [component_meta(i) for i in items])


def load_seed_components():
    try:
        data = json.loads(SEEDS_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except Exception:
        return []


def read_components():
    COMPONENTS_ROOT.mkdir(parents=True, exist_ok=True)
    meta = read_json(COMPONENT_INDEX, None)
    if not isinstance(meta, list):
        seeds = load_seed_components()
        meta = [component_meta(s) for s in seeds]
        write_component_index(meta)
        for seed in seeds:
            (COMPONENTS_ROOT / f'{safe_id(seed.get("id"))}.js').write_text(f'{seed.get("code") or ""}\n', encoding="utf-8")
    items = []
    for entry in meta:
        if not is_object(entry):
            continue
        code_file = COMPONENTS_ROOT / f'{safe_id(entry.get("id"))}.js'
        try:
            code = code_file.read_text(encoding="utf-8")
        except Exception:
            code = ""
        items.append({**entry, "downloads": int(js_number(entry.get("downloads"), 0)), "code": code})
    return sorted(items, key=lambda i: -(js_number(i.get("createdAt"), 0)))


def clean_tags(value, limit=8):
    raw = value if isinstance(value, list) else str(value or "").split(",")
    tags = []
    for tag in raw:
        tag = str(tag or "").strip()[:24]
        if tag:
            tags.append(tag)
    return tags[:limit]


def save_component(payload: dict) -> dict:
    items = read_components()
    pid = safe_id(payload.get("id") or f'component-{int(time.time()*1000)}-{random.choices("abcdefghijklmnopqrstuvwxyz0123456789", k=4)}'.replace(" ", ""))
    # Mirror JS: Date.now() + Math.random().toString(36).slice(2, 6)
    if not payload.get("id"):
        stamp = int(time.time() * 1000)
        rand = "".join(random.choices("0123456789abcdefghijklmnopqrstuvwxyz", k=6))[2:6] if False else "".join(random.choices("0123456789abcdefghijklmnopqrstuvwxyz", k=4))
        pid = safe_id(f"component-{stamp}-{rand}")
    code = str(payload.get("code") or "")[:20000]
    if not code.strip():
        raise ValueError("El componente no trae código")
    now = int(time.time() * 1000)
    previous = next((i for i in items if i.get("id") == pid), None)
    meta = {
        "id": pid,
        "name": str(payload.get("name") or "").strip()[:80] or "Componente sin nombre",
        "description": str(payload.get("description") or "").strip()[:240],
        "tags": clean_tags(payload.get("tags")),
        "author": str(payload.get("author") or "").strip()[:40] or "Anónimo",
        "category": str(payload.get("category") or "component").strip()[:40] or "component",
        "createdAt": (previous or {}).get("createdAt") or now,
        "updatedAt": now,
        "downloads": int(js_number((previous or {}).get("downloads"), 0)),
        "tree": clean_node(payload.get("tree")) if is_object(payload.get("tree")) else None,
    }
    nxt = [meta if i.get("id") == pid else i for i in items] if previous else [meta, *items]
    (COMPONENTS_ROOT / f"{pid}.js").write_text(code + "\n", encoding="utf-8")
    write_component_index(nxt)
    return {**meta, "code": code}


def touch_component(pid) -> dict | None:
    target = safe_id(pid)
    items = read_components()
    for item in items:
        if item.get("id") == target:
            item["downloads"] = int(js_number(item.get("downloads"), 0)) + 1
            write_component_index(items)
            return item
    return None


def remove_component(pid) -> bool:
    target = safe_id(pid)
    items = read_components()
    if not any(i.get("id") == target for i in items):
        return False
    (COMPONENTS_ROOT / f"{target}.js").unlink(missing_ok=True)
    write_component_index([i for i in items if i.get("id") != target])
    return True


def template_meta(item: dict) -> dict:
    return {k: v for k, v in item.items() if k != "code"}


def write_template_index(items) -> None:
    write_json(TEMPLATE_INDEX, [template_meta(i) for i in items])


def read_templates():
    TEMPLATES_ROOT.mkdir(parents=True, exist_ok=True)
    meta = read_json(TEMPLATE_INDEX, None)
    if not isinstance(meta, list):
        meta = []
        write_template_index(meta)
    items = []
    for entry in meta:
        if not is_object(entry):
            continue
        code_file = TEMPLATES_ROOT / f'{safe_id(entry.get("id"))}.js'
        try:
            code = code_file.read_text(encoding="utf-8")
        except Exception:
            code = ""
        items.append({**entry, "downloads": int(js_number(entry.get("downloads"), 0)), "code": code})

    def sort_key(item):
        order = item.get("order")
        order_value = float(order) if isinstance(order, (int, float)) else 999
        return (order_value, -js_number(item.get("createdAt"), 0))

    return sorted(items, key=sort_key)


def clean_template_list(value, transform, limit):
    raw = value if isinstance(value, list) else str(value or "").split(",")
    out = []
    for entry in raw:
        cleaned = transform(str(entry or "").strip())
        if cleaned:
            out.append(cleaned)
    return out[:limit]


def save_template(payload: dict) -> dict:
    items = read_templates()
    pid = safe_id(payload.get("id") or "")
    if not payload.get("id"):
        stamp = int(time.time() * 1000)
        rand = "".join(random.choices("0123456789abcdefghijklmnopqrstuvwxyz", k=4))
        pid = safe_id(f"template-{stamp}-{rand}")
    code = str(payload.get("code") or "")[:80000]
    if not code.strip():
        raise ValueError("La plantilla no trae código")
    now = int(time.time() * 1000)
    previous = next((i for i in items if i.get("id") == pid), None)
    try:
        order = float(payload.get("order"))
    except (TypeError, ValueError):
        order = 999
    meta = {
        "id": pid,
        "name": str(payload.get("name") or "").strip()[:80] or "Plantilla sin nombre",
        "description": str(payload.get("description") or "").strip()[:300],
        "tags": clean_template_list(payload.get("tags"), lambda t: t[:24], 8),
        "author": str(payload.get("author") or "").strip()[:40] or "Anónimo",
        "category": str(payload.get("category") or "other").strip()[:40] or "other",
        "icon": str(payload.get("icon") or "dashboard").strip()[:40] or "dashboard",
        "widgets": clean_template_list(payload.get("widgets"), lambda w: w[:40], 24),
        "sourceComponents": clean_template_list(payload.get("sourceComponents"), safe_id, 12),
        "order": order,
        "createdAt": (previous or {}).get("createdAt") or now,
        "updatedAt": now,
        "downloads": int(js_number((previous or {}).get("downloads"), 0)),
        "tree": clean_node(payload.get("tree")) if is_object(payload.get("tree")) else None,
    }
    nxt = [meta if i.get("id") == pid else i for i in items] if previous else [*items, meta]
    (TEMPLATES_ROOT / f"{pid}.js").write_text(code + "\n", encoding="utf-8")
    write_template_index(nxt)
    return {**meta, "code": code}


def touch_template(pid) -> dict | None:
    target = safe_id(pid)
    items = read_templates()
    for item in items:
        if item.get("id") == target:
            item["downloads"] = int(js_number(item.get("downloads"), 0)) + 1
            write_template_index(items)
            return item
    return None


def remove_template(pid) -> bool:
    target = safe_id(pid)
    items = read_templates()
    if not any(i.get("id") == target for i in items):
        return False
    (TEMPLATES_ROOT / f"{target}.js").unlink(missing_ok=True)
    write_template_index([i for i in items if i.get("id") != target])
    return True


# ------------------------------------------------------------------- the app
app = FastAPI(title="flet-box-UI server", docs_url=None, redoc_url=None)

# CORS: la SPA servida desde otro origen (Pages, localhost en desarrollo)
# necesita permiso para llamar a esta API. Por defecto se aceptan loopback,
# red local privada, github.io y pythonanywhere.com; CORS_ORIGINS (lista
# explícita) o CORS_ORIGIN_REGEX cierran el patrón, como en la API de Gasco.
_cors_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]
_cors_regex = os.environ.get("CORS_ORIGIN_REGEX", "").strip() or None
if not _cors_regex and not _cors_origins:
    _cors_regex = (
        r"^https?://("
        r"localhost|127\.0\.0\.1|\[::1\]"
        r"|192\.168\.\d{1,3}\.\d{1,3}"
        r"|10\.\d{1,3}\.\d{1,3}\.\d{1,3}"
        r"|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}"
        r"|[a-z0-9-]+\.github\.io"
        r"|[a-z0-9-]+\.pythonanywhere\.com"
        r"|[a-z0-9-]+\.pythonanywhereusercontent\.com"
        r")(:\d+)?$"
    )
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_origin_regex=_cors_regex,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {
        "ok": True,
        "appRoot": str(APP_ROOT),
        "projectsRoot": str(PROJECTS_ROOT),
        "componentsRoot": str(COMPONENTS_ROOT),
        "templatesRoot": str(TEMPLATES_ROOT),
    }


@app.get("/api/state")
def get_state():
    return read_state()


@app.put("/api/state")
def put_state(payload: dict = Body(...)):
    with write_lock:
        write_state({"projects": payload.get("projects"), "activeProject": payload.get("activeProject")})
    return {"ok": True}


@app.post("/api/export-scaffold")
def export_scaffold(payload: dict = Body(...)):
    try:
        return create_export_scaffold(payload)
    except Exception as error:  # mirror the JS handler: errors come back as { error }
        return {"error": str(error)}


@app.get("/api/components")
def list_components():
    with component_lock:
        return {"items": read_components()}


@app.post("/api/components")
def post_component(payload: dict = Body(...)):
    try:
        with component_lock:
            item = save_component(payload)
        return {"ok": True, "item": item}
    except ValueError as error:
        return JSONResponse({"error": str(error)}, status_code=400)


@app.post("/api/components/{item_id}/copy")
def copy_component(item_id: str):
    with component_lock:
        item = touch_component(item_id)
    return {"ok": True, "item": item}


@app.get("/api/components/{item_id}")
def get_component(item_id: str):
    with component_lock:
        items = read_components()
    item = next((i for i in items if i.get("id") == safe_id(item_id)), None)
    if item:
        return {"item": item, "code": item.get("code", "")}
    return {"error": "Componente no encontrado"}


@app.delete("/api/components/{item_id}")
def delete_component(item_id: str):
    with component_lock:
        ok = remove_component(item_id)
    return {"ok": ok}


@app.get("/api/templates")
def list_templates():
    with component_lock:
        return {"items": read_templates()}


@app.post("/api/templates")
def post_template(payload: dict = Body(...)):
    try:
        with component_lock:
            item = save_template(payload)
        return {"ok": True, "item": item}
    except ValueError as error:
        return JSONResponse({"error": str(error)}, status_code=400)


@app.post("/api/templates/{item_id}/copy")
def copy_template(item_id: str):
    with component_lock:
        item = touch_template(item_id)
    return {"ok": True, "item": item}


@app.get("/api/templates/{item_id}")
def get_template(item_id: str):
    with component_lock:
        items = read_templates()
    item = next((i for i in items if i.get("id") == safe_id(item_id)), None)
    if item:
        return {"item": item, "code": item.get("code", "")}
    return {"error": "Plantilla no encontrada"}


@app.delete("/api/templates/{item_id}")
def delete_template(item_id: str):
    with component_lock:
        ok = remove_template(item_id)
    return {"ok": ok}


@app.get("/docs", response_class=HTMLResponse)
def docs_page():
    rows = "".join(
        f"<tr><td><code>{method}</code></td><td><code>{path}</code></td><td>{desc}</td></tr>"
        for method, path, desc in API_DOCS
    )
    return (
        "<!DOCTYPE html><html lang='es'><head><meta charset='utf-8'>"
        "<title>flet-box-UI server — rutas</title>"
        "<style>body{font-family:system-ui,sans-serif;background:#09090b;color:#fafafa;margin:32px}code{background:#27272a;padding:2px 6px;border-radius:6px}table{border-collapse:collapse}td{padding:8px 14px;border-bottom:1px solid #27272a}</style>"
        "</head><body><h1>flet-box-UI server</h1>"
        f"<p>Raíz de la app: <code>{APP_ROOT}</code></p>"
        f"<table>{rows}</table></body></html>"
    )


def _static_media_type(path: Path) -> str:
    guessed, _ = mimetypes.guess_type(path.name)
    if path.suffix == ".js":
        return "text/javascript"
    if path.suffix == ".html":
        return "text/html"
    return guessed or "application/octet-stream"


@app.get("/{full_path:path}")
async def spa(request: Request, full_path: str):
    if full_path.startswith("api/"):
        return JSONResponse({"error": "Ruta no encontrada"}, status_code=404)
    relative = full_path or "index.html"
    if "." not in Path(relative).name:
        relative = "index.html"
    target = (APP_ROOT / relative.lstrip("/")).resolve()
    root = APP_ROOT.resolve()
    if target != root and root not in target.parents:
        return PlainTextResponse("Fuera de la raíz de la app", status_code=403)
    for candidate in (target, root / "index.html"):
        candidate = candidate.resolve()
        if candidate.is_file() and root in candidate.parents or candidate == root / "index.html":
            if candidate.is_file():
                return FileResponse(candidate, media_type=_static_media_type(candidate), headers={"Cache-Control": "no-cache"})
    return PlainTextResponse("No encontrado", status_code=404)


# PythonAnywhere/WSGI entry point (see wsgi.py); `app` stays the ASGI app.
application = app
