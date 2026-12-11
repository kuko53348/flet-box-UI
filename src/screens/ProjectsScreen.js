// screens/ProjectsScreen.js
// Galería de proyectos estilo M3E: cabecera con acciones rápidas (renombrar,
// GitHub, traductor, reportar, exportar, enlace, crear), buscador con acceso
// a Prompt IA, tarjetas con la miniatura real de la primera pantalla de cada
// proyecto y FAB para crear. Lee y escribe el mismo store que el lienzo.
import {
    Button,
    Column,
    Container,
    FloatingActionButton,
    Icon,
    Input,
    Menu,
    Modal,
    Row,
    SnackBar,
    Stack,
    Text,
    Tooltip,
    atLeast,
    clipboard,
    colors,
    formatErrorReport,
    goTo,
    stackPosition,
    useWatchState
} from 'flet-box';
import { countNodes } from '../database/widgetPreview.js';
import {
    addProject,
    deleteProject,
    getActiveProjectId,
    getProjects,
    openProject,
    renameProject,
    updateProjectIcon
} from '../database/projects/index.js';
import { exportProjectZip, optimizeAppIcon } from '../database/projects/projectExport.js';
import { openProjectExportSettings } from '../components/layouts/ProjectExportSettingsModal.js';
import { confirmAction } from '../components/layouts/ConfirmDialog.js';
import { getCodeModal } from '../components/layouts/CodeModal.js';
import { openStudioModal } from '../components/layouts/studioModals.js';
import { getGithubRepo, openGithubIssue, setGithubRepo } from '../database/supportLinks.js';
import { LANGUAGES, getLanguage, setLanguage } from '../database/language.js';
import { phoneScreen } from '../components/studioParts.js';

const notify = (message, type = 'success') => SnackBar({ message, type: /** @type {any} */ (type), duration: 2600 }).show();

// La cuadrícula vive en un host que se repinta cuando cambia el proyecto o la
// búsqueda: el store no re-monta la pantalla, así que hay que escucharlo.
let searchQuery = '';
let searchInput = null;
let cardsHost = null;
let headerHost = null;
let footerHost = null;
let fabHost = null;
let paintCards = null;
let paintChrome = null;
let watchingProjects = false;

// El botón traductor cambia el idioma de esta pantalla (ES ↔ EN). El resto de
// la app sigue en español; aquí se traduce todo lo que esta vista muestra.
let projectsLang = getLanguage();
const STRINGS = {
    es: {
        search: 'Buscar proyectos',
        create: 'Crear proyecto',
        created: ( /** @type {string} */name) => `${name} creado. Ábrelo con «Abrir».`,
        exportAll: 'Exportar todos',
        exportedOne: 'Proyecto exportado.',
        exportedMany: ( /** @type {number} */count) => `${count} proyectos exportados.`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `${done} de ${total} proyectos exportados.`,
        footer: 'Tus proyectos se guardan en FletBox UI Server.',
        open: 'Abrir',
        active: 'Activo',
        screens: ( /** @type {number} */count) => (count === 1 ? '1 pantalla' : `${count} pantallas`),
        widgets: ( /** @type {number} */count) => (count === 1 ? '1 widget' : `${count} widgets`),
        project: 'Proyecto',
        back: 'Ir al lienzo',
        rename: 'Renombrar',
        renameTitle: 'Renombrar proyecto',
        projectName: 'Nombre del proyecto',
        appName: 'Mi aplicación',
        renameHint: 'Solo cambia el nombre del proyecto; las pantallas y sus widgets no se tocan.',
        cancel: 'Cancelar',
        saveName: 'Guardar nombre',
        renamed: 'Proyecto renombrado.',
        configure: 'Configurar',
        changeIcon: 'Cambiar icono',
        appIcon: 'Icono de app',
        removeIcon: 'Quitar icono',
        exportZip: 'Exportar ZIP',
        delete: 'Eliminar',
        deleteTitle: 'Eliminar proyecto',
        deleteMsg: ( /** @type {string} */name) => `Se eliminará «${name}» con sus pantallas y widgets. Esta acción no se puede deshacer.`,
        deleted: 'Proyecto eliminado.',
        iconSaved: 'Icono guardado. Al exportar se crearán los tamaños necesarios.',
        iconError: 'No se pudo guardar el icono.',
        iconProcessError: 'No se pudo procesar el icono.',
        zipSaved: 'Proyecto descargado en ZIP.',
        zipError: 'No se pudo exportar el proyecto.',
        actionsOf: ( /** @type {string} */name) => `Acciones de ${name}`,
        noMatch: 'Ningún proyecto coincide con la búsqueda',
        noProjects: 'Todavía no hay proyectos',
        tryOther: 'Prueba con otro nombre.',
        createHint: 'Usa «Crear proyecto» para empezar.',
        copyLink: 'Copiar enlace',
        linkCopied: 'Enlace copiado.',
        reportIssue: 'Reportar issue',
        translateLabel: 'Idioma',
        promptIa: 'Prompt IA',
        github: 'GitHub',
        githubSettings: 'Configurar repo de GitHub',
        githubHint: 'Los issues y las publicaciones usan este repo. Formato: usuario/repo.',
        githubSaved: 'Repo de GitHub guardado.',
        githubInvalid: 'Usa el formato usuario/repo.',
        githubPublish: 'Abrir publicaciones (Pages)'
    },
    en: {
        search: 'Search projects',
        create: 'Create project',
        created: ( /** @type {string} */name) => `${name} created. Open it with «Open».`,
        exportAll: 'Export all',
        exportedOne: 'Project exported.',
        exportedMany: ( /** @type {number} */count) => `${count} projects exported.`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `${done} of ${total} projects exported.`,
        footer: 'Your projects are saved in FletBox UI Server.',
        open: 'Open',
        active: 'Active',
        screens: ( /** @type {number} */count) => (count === 1 ? '1 screen' : `${count} screens`),
        widgets: ( /** @type {number} */count) => (count === 1 ? '1 widget' : `${count} widgets`),
        project: 'Project',
        back: 'Back to canvas',
        rename: 'Rename',
        renameTitle: 'Rename project',
        projectName: 'Project name',
        appName: 'My application',
        renameHint: 'Only the project name changes; screens and widgets stay untouched.',
        cancel: 'Cancel',
        saveName: 'Save name',
        renamed: 'Project renamed.',
        configure: 'Configure',
        changeIcon: 'Change icon',
        appIcon: 'App icon',
        removeIcon: 'Remove icon',
        exportZip: 'Export ZIP',
        delete: 'Delete',
        deleteTitle: 'Delete project',
        deleteMsg: ( /** @type {string} */name) => `«${name}» will be deleted with its screens and widgets. This cannot be undone.`,
        deleted: 'Project deleted.',
        iconSaved: 'Icon saved. Required sizes are generated on export.',
        iconError: 'The icon could not be saved.',
        iconProcessError: 'The icon could not be processed.',
        zipSaved: 'Project downloaded as ZIP.',
        zipError: 'The project could not be exported.',
        actionsOf: ( /** @type {string} */name) => `Actions for ${name}`,
        noMatch: 'No projects match your search',
        noProjects: 'No projects yet',
        tryOther: 'Try another name.',
        createHint: 'Use «Create project» to get started.',
        copyLink: 'Copy link',
        linkCopied: 'Link copied.',
        reportIssue: 'Report issue',
        translateLabel: 'Language',
        promptIa: 'AI prompt',
        github: 'GitHub',
        githubSettings: 'Configure GitHub repo',
        githubHint: 'Issues and publishing use this repo. Format: user/repo.',
        githubSaved: 'GitHub repo saved.',
        githubInvalid: 'Use the user/repo format.',
        githubPublish: 'Open publishing (Pages)'
    },
    fr: {
        search: 'Rechercher des projets',
        create: 'Créer un projet',
        created: ( /** @type {string} */name) => `${name} créé. Ouvrez-le avec « Ouvrir ».`,
        exportAll: 'Tout exporter',
        exportedOne: 'Projet exporté.',
        exportedMany: ( /** @type {number} */count) => `${count} projets exportés.`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `${done} sur ${total} projets exportés.`,
        footer: 'Vos projets sont sauvegardés sur FletBox UI Server.',
        open: 'Ouvrir',
        active: 'Actif',
        screens: ( /** @type {number} */count) => (count === 1 ? '1 écran' : `${count} écrans`),
        widgets: ( /** @type {number} */count) => (count === 1 ? '1 widget' : `${count} widgets`),
        project: 'Projet',
        back: 'Retour au canevas',
        rename: 'Renommer',
        renameTitle: 'Renommer le projet',
        projectName: 'Nom du projet',
        appName: 'Mon application',
        renameHint: 'Seul le nom du projet change ; les écrans et les widgets ne sont pas touchés.',
        cancel: 'Annuler',
        saveName: 'Enregistrer',
        renamed: 'Projet renommé.',
        configure: 'Configurer',
        changeIcon: 'Changer l’icône',
        appIcon: 'Icône d’application',
        removeIcon: 'Retirer l’icône',
        exportZip: 'Exporter en ZIP',
        delete: 'Supprimer',
        deleteTitle: 'Supprimer le projet',
        deleteMsg: ( /** @type {string} */name) => `« ${name} » sera supprimé avec ses écrans et ses widgets. Cette action est irréversible.`,
        deleted: 'Projet supprimé.',
        iconSaved: 'Icône enregistrée. Les tailles seront générées à l’export.',
        iconError: 'L’icône n’a pas pu être enregistrée.',
        iconProcessError: 'L’icône n’a pas pu être traitée.',
        zipSaved: 'Projet téléchargé en ZIP.',
        zipError: 'Le projet n’a pas pu être exporté.',
        actionsOf: ( /** @type {string} */name) => `Actions pour ${name}`,
        noMatch: 'Aucun projet ne correspond à la recherche',
        noProjects: 'Pas encore de projets',
        tryOther: 'Essayez un autre nom.',
        createHint: 'Utilisez « Créer un projet » pour commencer.',
        copyLink: 'Copier le lien',
        linkCopied: 'Lien copié.',
        reportIssue: 'Signaler un problème',
        translateLabel: 'Langue',
        promptIa: 'Prompt IA',
        github: 'GitHub',
        githubSettings: 'Configurer le dépôt GitHub',
        githubHint: 'Les issues et les publications utilisent ce dépôt. Format : utilisateur/dépôt.',
        githubSaved: 'Dépôt GitHub enregistré.',
        githubInvalid: 'Utilisez le format utilisateur/dépôt.',
        githubPublish: 'Ouvrir la publication (Pages)'
    },
    pt: {
        search: 'Pesquisar projetos',
        create: 'Criar projeto',
        created: ( /** @type {string} */name) => `${name} criado. Abra-o com « Abrir ».`,
        exportAll: 'Exportar tudo',
        exportedOne: 'Projeto exportado.',
        exportedMany: ( /** @type {number} */count) => `${count} projetos exportados.`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `${done} de ${total} projetos exportados.`,
        footer: 'Os seus projetos são guardados no FletBox UI Server.',
        open: 'Abrir',
        active: 'Ativo',
        screens: ( /** @type {number} */count) => (count === 1 ? '1 tela' : `${count} telas`),
        widgets: ( /** @type {number} */count) => (count === 1 ? '1 widget' : `${count} widgets`),
        project: 'Projeto',
        back: 'Voltar ao canvas',
        rename: 'Renomear',
        renameTitle: 'Renomear projeto',
        projectName: 'Nome do projeto',
        appName: 'Minha aplicação',
        renameHint: 'Só o nome do projeto muda; telas e widgets ficam intactos.',
        cancel: 'Cancelar',
        saveName: 'Guardar nome',
        renamed: 'Projeto renomeado.',
        configure: 'Configurar',
        changeIcon: 'Mudar ícone',
        appIcon: 'Ícone da aplicação',
        removeIcon: 'Remover ícone',
        exportZip: 'Exportar ZIP',
        delete: 'Eliminar',
        deleteTitle: 'Eliminar projeto',
        deleteMsg: ( /** @type {string} */name) => `«${name}» será eliminado com as suas telas e widgets. Esta ação não pode ser anulada.`,
        deleted: 'Projeto eliminado.',
        iconSaved: 'Ícone guardado. Os tamanhos serão gerados na exportação.',
        iconError: 'Não foi possível guardar o ícone.',
        iconProcessError: 'Não foi possível processar o ícone.',
        zipSaved: 'Projeto descarregado em ZIP.',
        zipError: 'Não foi possível exportar o projeto.',
        actionsOf: ( /** @type {string} */name) => `Ações de ${name}`,
        noMatch: 'Nenhum projeto corresponde à pesquisa',
        noProjects: 'Ainda não há projetos',
        tryOther: 'Tente outro nome.',
        createHint: 'Use « Criar projeto » para começar.',
        copyLink: 'Copiar ligação',
        linkCopied: 'Ligação copiada.',
        reportIssue: 'Reportar problema',
        translateLabel: 'Idioma',
        promptIa: 'Prompt da IA',
        github: 'GitHub',
        githubSettings: 'Configurar repo do GitHub',
        githubHint: 'Issues e publicações usam este repo. Formato: utilizador/repo.',
        githubSaved: 'Repo do GitHub guardado.',
        githubInvalid: 'Use o formato utilizador/repo.',
        githubPublish: 'Abrir publicação (Pages)'
    },
    de: {
        search: 'Projekte suchen',
        create: 'Projekt erstellen',
        created: ( /** @type {string} */name) => `${name} erstellt. Öffne es mit „Öffnen“.`,
        exportAll: 'Alle exportieren',
        exportedOne: 'Projekt exportiert.',
        exportedMany: ( /** @type {number} */count) => `${count} Projekte exportiert.`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `${done} von ${total} Projekten exportiert.`,
        footer: 'Deine Projekte werden auf dem FletBox UI Server gespeichert.',
        open: 'Öffnen',
        active: 'Aktiv',
        screens: ( /** @type {number} */count) => (count === 1 ? '1 Bildschirm' : `${count} Bildschirme`),
        widgets: ( /** @type {number} */count) => (count === 1 ? '1 Widget' : `${count} Widgets`),
        project: 'Projekt',
        back: 'Zurück zur Leinwand',
        rename: 'Umbenennen',
        renameTitle: 'Projekt umbenennen',
        projectName: 'Projektname',
        appName: 'Meine App',
        renameHint: 'Nur der Projektname ändert sich; Bildschirme und Widgets bleiben unberührt.',
        cancel: 'Abbrechen',
        saveName: 'Name speichern',
        renamed: 'Projekt umbenannt.',
        configure: 'Konfigurieren',
        changeIcon: 'Symbol ändern',
        appIcon: 'App-Symbol',
        removeIcon: 'Symbol entfernen',
        exportZip: 'Als ZIP exportieren',
        delete: 'Löschen',
        deleteTitle: 'Projekt löschen',
        deleteMsg: ( /** @type {string} */name) => `„${name}“ wird mit seinen Bildschirmen und Widgets gelöscht. Das kann nicht rückgängig gemacht werden.`,
        deleted: 'Projekt gelöscht.',
        iconSaved: 'Symbol gespeichert. Die Größen werden beim Export erstellt.',
        iconError: 'Das Symbol konnte nicht gespeichert werden.',
        iconProcessError: 'Das Symbol konnte nicht verarbeitet werden.',
        zipSaved: 'Projekt als ZIP heruntergeladen.',
        zipError: 'Das Projekt konnte nicht exportiert werden.',
        actionsOf: ( /** @type {string} */name) => `Aktionen für ${name}`,
        noMatch: 'Keine Projekte entsprechen der Suche',
        noProjects: 'Noch keine Projekte',
        tryOther: 'Versuch einen anderen Namen.',
        createHint: 'Nutze „Projekt erstellen“, um zu beginnen.',
        copyLink: 'Link kopieren',
        linkCopied: 'Link kopiert.',
        reportIssue: 'Problem melden',
        translateLabel: 'Sprache',
        promptIa: 'KI-Prompt',
        github: 'GitHub',
        githubSettings: 'GitHub-Repo einrichten',
        githubHint: 'Issues und Veröffentlichungen nutzen dieses Repo. Format: Benutzer/Repo.',
        githubSaved: 'GitHub-Repo gespeichert.',
        githubInvalid: 'Nutze das Format Benutzer/Repo.',
        githubPublish: 'Veröffentlichung öffnen (Pages)'
    },
    ja: {
        search: 'プロジェクトを検索',
        create: 'プロジェクトを作成',
        created: ( /** @type {string} */name) => `${name} を作成しました。「開く」で開けます。`,
        exportAll: 'すべてエクスポート',
        exportedOne: 'プロジェクトをエクスポートしました。',
        exportedMany: ( /** @type {number} */count) => `${count} 件のプロジェクトをエクスポートしました。`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `${total} 件中 ${done} 件をエクスポートしました。`,
        footer: 'プロジェクトは FletBox UI Server に保存されます。',
        open: '開く',
        active: 'アクティブ',
        screens: ( /** @type {number} */count) => `${count} 画面`,
        widgets: ( /** @type {number} */count) => `${count} ウィジェット`,
        project: 'プロジェクト',
        back: 'キャンバスへ戻る',
        rename: '名前を変更',
        renameTitle: 'プロジェクト名を変更',
        projectName: 'プロジェクト名',
        appName: '私のアプリ',
        renameHint: 'プロジェクト名だけが変わります。画面とウィジェットはそのままです。',
        cancel: 'キャンセル',
        saveName: '名前を保存',
        renamed: 'プロジェクト名を変更しました。',
        configure: '設定',
        changeIcon: 'アイコンを変更',
        appIcon: 'アプリアイコン',
        removeIcon: 'アイコンを削除',
        exportZip: 'ZIPでエクスポート',
        delete: '削除',
        deleteTitle: 'プロジェクトを削除',
        deleteMsg: ( /** @type {string} */name) => `「${name}」は画面とウィジェットごと削除されます。この操作は元に戻せません。`,
        deleted: 'プロジェクトを削除しました。',
        iconSaved: 'アイコンを保存しました。サイズはエクスポート時に作成されます。',
        iconError: 'アイコンを保存できませんでした。',
        iconProcessError: 'アイコンを処理できませんでした。',
        zipSaved: 'ZIPをダウンロードしました。',
        zipError: 'プロジェクトをエクスポートできませんでした。',
        actionsOf: ( /** @type {string} */name) => `${name} のアクション`,
        noMatch: '検索に一致するプロジェクトはありません',
        noProjects: 'まだプロジェクトがありません',
        tryOther: '別の名前を試してください。',
        createHint: '「プロジェクトを作成」から始めましょう。',
        copyLink: 'リンクをコピー',
        linkCopied: 'リンクをコピーしました。',
        reportIssue: '問題を報告',
        translateLabel: '言語',
        promptIa: 'AIプロンプト',
        github: 'GitHub',
        githubSettings: 'GitHubリポジトリを設定',
        githubHint: 'Issueと公開にはこのリポジトリを使います。形式：ユーザー/リポジトリ。',
        githubSaved: 'GitHubリポジトリを保存しました。',
        githubInvalid: 'ユーザー/リポジトリ の形式で入力してください。',
        githubPublish: '公開設定を開く (Pages)'
    },
    zh: {
        search: '搜索项目',
        create: '创建项目',
        created: ( /** @type {string} */name) => `已创建 ${name}。点击「打开」打开它。`,
        exportAll: '导出全部',
        exportedOne: '项目已导出。',
        exportedMany: ( /** @type {number} */count) => `已导出 ${count} 个项目。`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `已导出 ${total} 个项目中的 ${done} 个。`,
        footer: '你的项目保存在 FletBox UI Server 上。',
        open: '打开',
        active: '当前',
        screens: ( /** @type {number} */count) => `${count} 个屏幕`,
        widgets: ( /** @type {number} */count) => `${count} 个小部件`,
        project: '项目',
        back: '返回画布',
        rename: '重命名',
        renameTitle: '重命名项目',
        projectName: '项目名称',
        appName: '我的应用',
        renameHint: '只更改项目名称；屏幕和小部件不会受影响。',
        cancel: '取消',
        saveName: '保存名称',
        renamed: '项目已重命名。',
        configure: '配置',
        changeIcon: '更换图标',
        appIcon: '应用图标',
        removeIcon: '移除图标',
        exportZip: '导出 ZIP',
        delete: '删除',
        deleteTitle: '删除项目',
        deleteMsg: ( /** @type {string} */name) => `将连同屏幕和小部件一起删除「${name}」。此操作无法撤销。`,
        deleted: '项目已删除。',
        iconSaved: '图标已保存。导出时将生成所需尺寸。',
        iconError: '无法保存图标。',
        iconProcessError: '无法处理图标。',
        zipSaved: '项目已下载为 ZIP。',
        zipError: '无法导出项目。',
        actionsOf: ( /** @type {string} */name) => `${name} 的操作`,
        noMatch: '没有与搜索匹配的项目',
        noProjects: '还没有项目',
        tryOther: '试试其他名称。',
        createHint: '使用「创建项目」开始。',
        copyLink: '复制链接',
        linkCopied: '链接已复制。',
        reportIssue: '报告问题',
        translateLabel: '语言',
        promptIa: 'AI 提示词',
        github: 'GitHub',
        githubSettings: '配置 GitHub 仓库',
        githubHint: 'Issue 和发布使用此仓库。格式：用户/仓库。',
        githubSaved: 'GitHub 仓库已保存。',
        githubInvalid: '请使用 用户/仓库 格式。',
        githubPublish: '打开发布设置 (Pages)'
    },
    ko: {
        search: '프로젝트 검색',
        create: '프로젝트 만들기',
        created: ( /** @type {string} */name) => `${name} 프로젝트를 만들었습니다. 「열기」로 여세요.`,
        exportAll: '모두 내보내기',
        exportedOne: '프로젝트를 내보냈습니다.',
        exportedMany: ( /** @type {number} */count) => `${count}개의 프로젝트를 내보냈습니다.`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `${total}개 중 ${done}개를 내보냈습니다.`,
        footer: '프로젝트는 FletBox UI Server에 저장됩니다.',
        open: '열기',
        active: '활성',
        screens: ( /** @type {number} */count) => `화면 ${count}개`,
        widgets: ( /** @type {number} */count) => `위젯 ${count}개`,
        project: '프로젝트',
        back: '캔버스로 돌아가기',
        rename: '이름 바꾸기',
        renameTitle: '프로젝트 이름 바꾸기',
        projectName: '프로젝트 이름',
        appName: '내 앱',
        renameHint: '프로젝트 이름만 바뀝니다. 화면과 위젯은 그대로입니다.',
        cancel: '취소',
        saveName: '이름 저장',
        renamed: '프로젝트 이름을 바꿨습니다.',
        configure: '구성',
        changeIcon: '아이콘 변경',
        appIcon: '앱 아이콘',
        removeIcon: '아이콘 제거',
        exportZip: 'ZIP으로 내보내기',
        delete: '삭제',
        deleteTitle: '프로젝트 삭제',
        deleteMsg: ( /** @type {string} */name) => `「${name}」은(는) 화면과 위젯과 함께 삭제됩니다. 되돌릴 수 없습니다.`,
        deleted: '프로젝트를 삭제했습니다.',
        iconSaved: '아이콘이 저장되었습니다. 크기는 내보낼 때 생성됩니다.',
        iconError: '아이콘을 저장할 수 없습니다.',
        iconProcessError: '아이콘을 처리할 수 없습니다.',
        zipSaved: 'ZIP으로 다운로드했습니다.',
        zipError: '프로젝트를 내보낼 수 없습니다.',
        actionsOf: ( /** @type {string} */name) => `${name} 작업`,
        noMatch: '검색과 일치하는 프로젝트가 없습니다',
        noProjects: '아직 프로젝트가 없습니다',
        tryOther: '다른 이름을 시도해 보세요.',
        createHint: '「프로젝트 만들기」로 시작하세요.',
        copyLink: '링크 복사',
        linkCopied: '링크를 복사했습니다.',
        reportIssue: '문제 보고',
        translateLabel: '언어',
        promptIa: 'AI 프롬프트',
        github: 'GitHub',
        githubSettings: 'GitHub 리포지토리 구성',
        githubHint: '이슈와 게시에는 이 리포지토리를 사용합니다. 형식: 사용자/리포지토리.',
        githubSaved: 'GitHub 리포지토리가 저장되었습니다.',
        githubInvalid: '사용자/리포지토리 형식으로 입력하세요.',
        githubPublish: '게시 설정 열기 (Pages)'
    },
    ru: {
        search: 'Поиск проектов',
        create: 'Создать проект',
        created: ( /** @type {string} */name) => `Создан проект «${name}». Откройте его кнопкой «Открыть».`,
        exportAll: 'Экспорт всех',
        exportedOne: 'Проект экспортирован.',
        exportedMany: ( /** @type {number} */count) => `Экспортировано проектов: ${count}.`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `Экспортировано ${done} из ${total} проектов.`,
        footer: 'Ваши проекты хранятся на FletBox UI Server.',
        open: 'Открыть',
        active: 'Активный',
        screens: ( /** @type {number} */count) => (count === 1 ? '1 экран' : `${count} экранов`),
        widgets: ( /** @type {number} */count) => (count === 1 ? '1 виджет' : `${count} виджетов`),
        project: 'Проект',
        back: 'Назад к холсту',
        rename: 'Переименовать',
        renameTitle: 'Переименовать проект',
        projectName: 'Название проекта',
        appName: 'Мое приложение',
        renameHint: 'Меняется только название проекта; экраны и виджеты не затрагиваются.',
        cancel: 'Отмена',
        saveName: 'Сохранить название',
        renamed: 'Проект переименован.',
        configure: 'Настроить',
        changeIcon: 'Сменить значок',
        appIcon: 'Значок приложения',
        removeIcon: 'Убрать значок',
        exportZip: 'Экспорт в ZIP',
        delete: 'Удалить',
        deleteTitle: 'Удалить проект',
        deleteMsg: ( /** @type {string} */name) => `«${name}» будет удалён вместе с экранами и виджетами. Это действие нельзя отменить.`,
        deleted: 'Проект удалён.',
        iconSaved: 'Значок сохранён. Размеры будут созданы при экспорте.',
        iconError: 'Не удалось сохранить значок.',
        iconProcessError: 'Не удалось обработать значок.',
        zipSaved: 'Проект загружен в ZIP.',
        zipError: 'Не удалось экспортировать проект.',
        actionsOf: ( /** @type {string} */name) => `Действия для ${name}`,
        noMatch: 'Нет проектов, соответствующих поиску',
        noProjects: 'Пока нет проектов',
        tryOther: 'Попробуйте другое название.',
        createHint: 'Нажмите «Создать проект», чтобы начать.',
        copyLink: 'Копировать ссылку',
        linkCopied: 'Ссылка скопирована.',
        reportIssue: 'Сообщить о проблеме',
        translateLabel: 'Язык',
        promptIa: 'Промпт для ИИ',
        github: 'GitHub',
        githubSettings: 'Настроить репозиторий GitHub',
        githubHint: 'Issues и публикации используют этот репозиторий. Формат: пользователь/репозиторий.',
        githubSaved: 'Репозиторий GitHub сохранён.',
        githubInvalid: 'Используйте формат пользователь/репозиторий.',
        githubPublish: 'Открыть публикацию (Pages)'
    },
    da: {
        search: 'Søg projekter',
        create: 'Opret projekt',
        created: ( /** @type {string} */name) => `${name} er oprettet. Åbn det med „Åbn“.`,
        exportAll: 'Eksportér alle',
        exportedOne: 'Projekt eksporteret.',
        exportedMany: ( /** @type {number} */count) => `${count} projekter eksporteret.`,
        exportedSome: ( /** @type {number} */done, /** @type {number} */total) => `${done} af ${total} projekter eksporteret.`,
        footer: 'Dine projekter gemmes på FletBox UI Server.',
        open: 'Åbn',
        active: 'Aktiv',
        screens: ( /** @type {number} */count) => (count === 1 ? '1 skærm' : `${count} skærme`),
        widgets: ( /** @type {number} */count) => (count === 1 ? '1 widget' : `${count} widgets`),
        project: 'Projekt',
        back: 'Tilbage til lærredet',
        rename: 'Omdøb',
        renameTitle: 'Omdøb projekt',
        projectName: 'Projektnavn',
        appName: 'Min app',
        renameHint: 'Kun projektnavnet ændres; skærme og widgets er urørte.',
        cancel: 'Annuller',
        saveName: 'Gem navn',
        renamed: 'Projekt omdøbt.',
        configure: 'Konfigurér',
        changeIcon: 'Skift ikon',
        appIcon: 'App-ikon',
        removeIcon: 'Fjern ikon',
        exportZip: 'Eksportér ZIP',
        delete: 'Slet',
        deleteTitle: 'Slet projekt',
        deleteMsg: ( /** @type {string} */name) => `„${name}“ slettes sammen med sine skærme og widgets. Dette kan ikke fortrydes.`,
        deleted: 'Projekt slettet.',
        iconSaved: 'Ikon gemt. Størrelser oprettes ved eksport.',
        iconError: 'Ikonet kunne ikke gemmes.',
        iconProcessError: 'Ikonet kunne ikke behandles.',
        zipSaved: 'Projekt downloadet som ZIP.',
        zipError: 'Projektet kunne ikke eksporteres.',
        actionsOf: ( /** @type {string} */name) => `Handlinger for ${name}`,
        noMatch: 'Ingen projekter matcher søgningen',
        noProjects: 'Ingen projekter endnu',
        tryOther: 'Prøv et andet navn.',
        createHint: 'Brug „Opret projekt“ for at komme i gang.',
        copyLink: 'Kopiér link',
        linkCopied: 'Link kopieret.',
        reportIssue: 'Rapportér problem',
        translateLabel: 'Sprog',
        promptIa: 'AI-prompt',
        github: 'GitHub',
        githubSettings: 'Konfigurér GitHub-repo',
        githubHint: 'Issues og udgivelse bruger dette repo. Format: bruger/repo.',
        githubSaved: 'GitHub-repo gemt.',
        githubInvalid: 'Brug formatet bruger/repo.',
        githubPublish: 'Åbn udgivelse (Pages)'
    }
};
const t = () => STRINGS[projectsLang] || STRINGS.es;

// Un solo modal de renombrar, reutilizado entre proyectos.
let renameModal = null;
let renameInput = null;
let renameTarget = null;

const chooseProjectIcon = (project) => {
    // No existe widget file-input en flet-box; se crea un input temporal (fuera
    // del árbol del framework) solo para el diálogo nativo.
    const input = /** @type {HTMLInputElement} */ (document.createElementNS('http://www.w3.org/1999/xhtml', 'input'));
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async() => {
        const file = input.files?.[0];
        if (!file) return;
        try {
            const source = await optimizeAppIcon(file);
            if (!updateProjectIcon(project.id, source)) throw new Error(t().iconError);
            notify(t().iconSaved);
        } catch (error) {
            notify(error.message || t().iconProcessError, 'error');
        }
    };
    input.click();
};

const exportProject = async(project) => {
    if (!project) return;
    try {
        await exportProjectZip(project);
        notify(t().zipSaved);
    } catch (error) {
        notify(error.message || t().zipError, 'error');
    }
};

const exportAllProjects = async(projects) => {
    let exported = 0;
    for (const project of projects) {
        try {
            await exportProjectZip(project);
            exported += 1;
        } catch {
            // Un proyecto roto no detiene la exportación del resto.
        }
    }
    if (exported === projects.length) notify(exported === 1 ? t().exportedOne : t().exportedMany(exported));
    else notify(t().exportedSome(exported, projects.length), 'error');
};

const saveRename = () => {
    const name = String(renameInput?.getValue?. () || '').trim();
    if (!renameTarget) return;
    if (name) renameProject(renameTarget.id, name);
    renameModal?.close();
    if (name) notify(t().renamed);
};

const openRename = (project) => {
    const s = t();
    renameTarget = project;
    const content = Column({
        gap: 16,
        alignItems: 'stretch',
        children: [
            Input({
                value: project.name || '',
                label: s.projectName,
                placeholder: s.appName,
                iconLeft: 'edit',
                fullWidth: true,
                borderRadius: 8,
                ref: (instance) => { renameInput = instance; },
                onEnter: saveRename
            }),
            Text({
                text: s.renameHint,
                size: 14,
                color: colors.textSecondary
            }),
            Row({
                gap: 8,
                justifyContent: 'flex-end',
                children: [
                    Button({ text: s.cancel, variant: 'text', onPress: () => renameModal?.close() }),
                    Button({ text: s.saveName, iconLeft: 'check', onPress: saveRename })
                ]
            })
        ]
    });
    if (!renameModal) {
        renameModal = Modal({
            title: s.renameTitle,
            content,
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 420,
            borderRadius: 16
        });
    } else renameModal.updateContent(content);
    renameModal.open();
    queueMicrotask(() => {
        renameInput?.focus?. ();
        const field = renameInput?.querySelector?. ('input');
        if (field instanceof HTMLInputElement) field.select();
    });
};

let githubModal = null;
let githubInput = null;

const openGithubSettings = () => {
    const s = t();
    const content = Column({
        gap: 16,
        alignItems: 'stretch',
        children: [
            Text({ text: s.githubHint, size: 14, color: colors.textSecondary }),
            Input({
                value: getGithubRepo(),
                label: 'GitHub',
                placeholder: 'tuusuario/tu-repo',
                iconLeft: 'code',
                fullWidth: true,
                borderRadius: 8,
                ref: (instance) => { githubInput = instance; }
            }),
            Row({
                gap: 8,
                wrap: true,
                justifyContent: 'flex-end',
                children: [
                    Button({
                        text: s.githubPublish,
                        variant: 'outlined',
                        iconLeft: 'upload_file',
                        onPress: () => {
                            const repo = String(githubInput?.getValue?. () || '').trim() || getGithubRepo();
                            if (typeof window !== 'undefined') window.open(`https://github.com/${repo}/settings/pages`, '_blank', 'noopener');
                        }
                    }),
                    Button({
                        text: s.saveName,
                        iconLeft: 'check',
                        onPress: () => {
                            if (setGithubRepo(String(githubInput?.getValue?. () || ''))) {
                                githubModal?.close();
                                notify(s.githubSaved);
                            } else {
                                notify(s.githubInvalid, 'error');
                            }
                        }
                    })
                ]
            })
        ]
    });
    if (!githubModal) {
        githubModal = Modal({
            title: s.githubSettings,
            content,
            closeOnOverlayClick: true,
            closeOnEsc: true,
            width: 420,
            borderRadius: 16
        });
    } else githubModal.updateContent(content);
    githubModal.open();
};

const menuItems = (project, total) => {
    const s = t();
    return [
        { text: s.rename, icon: 'edit', onPress: () => openRename(project) },
        { text: s.configure, icon: 'tune', onPress: () => openProjectExportSettings(project) },
        {
            text: project.appIcon?.source ? s.changeIcon : s.appIcon,
            icon: 'image',
            onPress: () => chooseProjectIcon(project)
        },
        ...(project.appIcon?.source
            ? [{ text: s.removeIcon, icon: 'hide_image', onPress: () => updateProjectIcon(project.id, '') }]
            : []),
        { text: s.exportZip, icon: 'download', onPress: () => exportProject(project) },
        {
            text: s.delete,
            icon: 'delete',
            danger: true,
            disabled: total <= 1,
            onPress: () => confirmAction({
                key: 'delete-project-' + project.id,
                title: s.deleteTitle,
                message: s.deleteMsg(project.name || s.project),
                confirmText: s.delete,
                cancelText: s.cancel,
                variant: 'danger',
                onConfirm: () => {
                    deleteProject(project.id);
                    notify(s.deleted);
                }
            })
        }
    ];
};

// Miniatura viva: el mismo teléfono del lienzo con el chrome del proyecto.
const projectThumb = (project, onOpen) => {
    const firstScreen = Array.isArray(project.screens) ? project.screens[0] : null;
    const hasContent = firstScreen && Array.isArray(firstScreen.canvas) && firstScreen.canvas.length > 0;
    const chrome = project.chrome || {};
    const showAppBar = Boolean(chrome.appBar) && firstScreen?.chrome?.showAppBar !== false;
    const showBottomNav = Boolean(chrome.bottomNav) && firstScreen?.chrome?.showBottomNav !== false;
    const items = hasContent
        ? [
            ...(showAppBar ? [chrome.appBar] : []),
            ...firstScreen.canvas,
            ...(showBottomNav ? [chrome.bottomNav] : [])
        ]
        : [];

    const frame = Container({
        width: '100%',
        height: 220,
        borderRadius: 12,
        overflow: 'hidden',
        gradient: `linear-gradient(165deg, ${colors.primaryBg}, ${colors.surface})`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        alignItems: 'center',
        paddingTop: 16,
        cursor: 'pointer',
        onClick: onOpen,
        child: hasContent
            ? Container({
                width: 360,
                height: 740,
                flexShrink: 0,
                // Recorte legible: el teléfono casi a tamaño real y la tarjeta
                // muestra su parte superior, sin huecos laterales vacíos.
                transform: 'scale(0.85)',
                transformOrigin: 'top center',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'flex-start',
                child: phoneScreen({
                    items,
                    preview: true,
                    device: 'Móvil',
                    zoom: 100,
                    showAppBar,
                    showBottomNav,
                    screenLayout: firstScreen.layout || {}
                })
            })
            : Container({
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                child: Icon({ name: 'smartphone', size: 40, color: colors.textSecondary })
            })
    });
    // La miniatura llena el ancho de su tarjeta: la escala se calcula con el
    // ancho real del marco (la rejilla cambia de columnas con el viewport) en
    // vez de un fijo que dejaba huecos laterales en pantallas anchas.
    frame.onMount((el) => {
        const inner = /** @type {HTMLElement} */ (el.firstElementChild);
        if (!inner) return;
        const apply = () => {
            const w = el.clientWidth || 360;
            const scale = Math.min(1.3, Math.max(0.7, (w - 32) / 360));
            inner.style.transform = `scale(${scale})`;
        };
        apply();
        if (typeof ResizeObserver !== 'undefined') {
            const observer = new ResizeObserver(apply);
            observer.observe(el);
            el.onUnmount(() => observer.disconnect());
        }
    });
    return frame;
};

const projectCard = (project, activeId, total) => {
    const s = t();
    const isActive = project.id === activeId;
    const screens = Array.isArray(project.screens) ? project.screens : [];
    const widgetCount = screens.reduce((sum, screen) => sum + countNodes(screen.canvas || []), 0);
    const screenLabel = s.screens(screens.length);
    const widgetLabel = s.widgets(widgetCount);
    const open = () => {
        openProject(project.id);
        goTo('/home');
    };

    return Container({
        width: '100%',
        padding: 8,
        borderRadius: 16,
        bgColor: colors.card,
        border: `1px solid ${isActive ? colors.primary : colors.border}`,
        boxShadow: `0 3px 10px ${colors.shadow}`,
        child: Column({
            gap: 12,
            alignItems: 'stretch',
            children: [
                projectThumb(project, open),
                Row({
                    gap: 8,
                    alignItems: 'center',
                    padding: '0 8px 8px',
                    children: [
                        Column({
                            flex: 1,
                            minWidth: 0,
                            gap: 4,
                            alignItems: 'stretch',
                            children: [
                                Text({
                                    text: project.name || s.project,
                                    size: 18,
                                    weight: 700,
                                    color: colors.text,
                                    overflow: 'hidden',
                                    whiteSpace: 'nowrap',
                                    textOverflow: 'ellipsis'
                                }),
                                Text({
                                    text: `${screenLabel} · ${widgetLabel}`,
                                    size: 14,
                                    color: colors.textSecondary,
                                    overflow: 'hidden',
                                    whiteSpace: 'nowrap'
                                })
                            ]
                        }),
                        isActive
                            ? Container({
                                padding: '4px 8px',
                                borderRadius: 999,
                                bgColor: colors.primaryBg,
                                child: Text({ text: s.active, size: 12, weight: 600, color: colors.primary })
                            })
                            : null,
                        Button({
                            text: s.open,
                            variant: 'outlined',
                            borderRadius: 999,
                            onPress: open
                        }),
                        Menu({
                            label: s.actionsOf(project.name || s.project),
                            items: menuItems(project, total)
                        })
                    ].filter(Boolean)
                })
            ]
        })
    });
};

const projectsGrid = (projects, allCount) => {
    const s = t();
    if (!projects.length) {
        return Container({
            width: '100%',
            padding: 48,
            borderRadius: 16,
            border: `1px solid ${colors.border}`,
            bgColor: colors.surface,
            child: Column({
                gap: 12,
                alignItems: 'center',
                children: [
                    Icon({ name: allCount ? 'search_off' : 'folder_off', size: 40, color: colors.textSecondary }),
                    Text({
                        text: allCount ? s.noMatch : s.noProjects,
                        size: 18,
                        weight: 600,
                        color: colors.text
                    }),
                    Text({
                        text: allCount ? s.tryOther : s.createHint,
                        size: 14,
                        color: colors.textSecondary
                    })
                ]
            })
        });
    }
    return Container({
        width: '100%',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
        gap: 24,
        alignItems: 'stretch',
        children: projects.map((project) => projectCard(project, getActiveProjectId(), allCount))
    });
};

const iconAction = (name, label, onPress, disabled = false) => Tooltip({
    text: label,
    position: 'bottom',
    child: Button({
        icon: name,
        variant: 'text',
        width: 40,
        height: 40,
        padding: 0,
        borderRadius: 999,
        color: colors.textSecondary,
        disabled,
        'aria-label': label,
        onPress
    })
});

// El traductor: cambia el idioma de esta pantalla y repinta cabecera, pie,
// FAB y tarjetas conservando lo escrito en la búsqueda.
const setProjectsLanguage = ( /** @type {string} */code) => {
    const value = String(searchInput?.getValue?. () || searchQuery || '');
    projectsLang = code;
    setLanguage(code);
    paintChrome?. ();
    searchInput?.setValue?. (value);
    paintCards?. ();
};

export const ProjectsScreen = () => {
    const createProject = () => {
        const project = addProject('');
        notify(t().created(project.name));
    };

    const applySearch = (value) => {
        searchQuery = String(value || '');
        paintCards?. ();
    };

    const openExternal = ( /** @type {string} */url) => {
        if (typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
    };

    // Hosts que se repintan: cabecera, pie y FAB llevan textos del idioma.
    headerHost = Container({ width: '100%' });
    footerHost = Container({ width: '100%' });
    fabHost = Container({});
    cardsHost = Container({ width: '100%' });

    paintCards = () => {
        const all = getProjects();
        const query = searchQuery.trim().toLowerCase();
        const visible = query
            ? all.filter((project) => String(project.name || '').toLowerCase().includes(query))
            : all;
        cardsHost.replaceChildren(projectsGrid(visible, all.length));
    };

    paintChrome = () => {
        const s = t();
        const isWide = atLeast('md');
        const all = getProjects();
        const activeProject = all.find((project) => project.id === getActiveProjectId()) || all[0] || null;

        const copyLink = () => {
            if (typeof window !== 'undefined') clipboard.copy(window.location.href);
            notify(s.linkCopied);
        };
        const reportIssue = () => openGithubIssue(formatErrorReport({ app: 'FletBox Studio' }));
        const openPromptIa = () => {
            getCodeModal(5);
            openStudioModal('code');
        };

        const row1 = Row({
            gap: 12,
            wrap: true,
            alignItems: 'center',
            children: [
                iconAction('arrow_back', s.back, () => goTo('/home')),
                iconAction('edit', s.rename, () => activeProject && openRename(activeProject), !activeProject),
                isWide ? Text({ text: 'flet-box Studio', size: 18, weight: 700, color: colors.text }) : null,
                Button({
                    text: s.github,
                    icon: 'code',
                    variant: 'outlined',
                    height: 40,
                    borderRadius: 999,
                    'aria-label': s.github,
                    onPress: () => openExternal(`https://github.com/${getGithubRepo()}`)
                }),
                iconAction('manage_accounts', s.githubSettings, openGithubSettings),
                Menu({
                    icon: 'translate',
                    label: s.translateLabel,
                    items: LANGUAGES.map((language) => ({
                        text: language.label,
                        icon: language.code === projectsLang ? 'check' : undefined,
                        onPress: () => setProjectsLanguage(language.code)
                    }))
                }),
                Container({ flex: 1 }),
                iconAction('bug_report', s.reportIssue, reportIssue),
                iconAction('upload_file', s.exportAll, () => exportAllProjects(getProjects())),
                iconAction('link', s.copyLink, copyLink),
                Button({
                    icon: 'add',
                    variant: 'text',
                    width: 40,
                    height: 40,
                    padding: 0,
                    borderRadius: 999,
                    color: colors.primary,
                    'aria-label': s.create,
                    onPress: createProject
                })
            ].filter(Boolean)
        });

        const row2 = Row({
            gap: '0.1875rem',
            alignItems: 'center',
            children: [
                Container({
                    flex: 1,
                    minWidth: 0,
                    bgColor: colors.card,
                    border: `1px solid ${colors.gray500}`,
                    borderRadius: '999px 8px 8px 999px',
                    overflow: 'hidden',
                    child: Input({
                        placeholder: s.search,
                        iconLeft: 'search',
                        fullWidth: true,
                        borderRadius: 0,
                        ref: (instance) => { searchInput = instance; },
                        onChange: applySearch
                    })
                }),
                Button({
                    text: 'AI',
                    icon: 'auto_awesome',
                    variant: 'filled',
                    bgColor: colors.card,
                    borderColor: colors.border,
                    color: colors.text,
                    height: 42,
                    borderRadius: '8px 999px 999px 8px',
                    'aria-label': s.promptIa,
                    onPress: openPromptIa
                })
            ]
        });

        headerHost.replaceChildren(Column({
            gap: 12,
            alignItems: 'stretch',
            children: [row1, row2]
        }));

        footerHost.replaceChildren(Row({
            gap: 8,
            wrap: true,
            alignItems: 'center',
            children: [
                Icon({ name: 'lock', size: 18, color: colors.textSecondary }),
                Text({
                    text: s.footer,
                    size: 14,
                    color: colors.textSecondary,
                    flex: 1,
                    minWidth: 200
                }),
                Button({
                    text: s.exportAll,
                    iconLeft: 'download',
                    variant: 'text',
                    onPress: () => exportAllProjects(getProjects())
                })
            ]
        }));

        fabHost.replaceChildren(FloatingActionButton({
            icon: 'add',
            label: s.create,
            extended: true,
            onPress: createProject
        }));
    };

    paintChrome();
    paintCards();

    if (!watchingProjects) {
        watchingProjects = true;
        useWatchState('builder.projects', () => paintCards?. ());
        useWatchState('builder.activeProject', () => paintCards?. ());
    }

    return Container({
        width: '100%',
        height: '100%',
        minHeight: '100%',
        boxSizing: 'border-box',
        bgColor: colors.background,
        child: Stack({
            width: '100%',
            height: '100%',
            children: [
                Column({
                    width: '100%',
                    height: '100%',
                    gap: 0,
                    alignItems: 'stretch',
                    children: [
                        Container({
                            width: '100%',
                            padding: '12px 24px',
                            bgColor: colors.surface,
                            borderBottom: `1px solid ${colors.border}`,
                            flexShrink: 0,
                            child: headerHost
                        }),
                        Container({
                            width: '100%',
                            flex: 1,
                            minHeight: 0,
                            overflow: 'auto',
                            padding: 24,
                            paddingBottom: 96,
                            boxSizing: 'border-box',
                            child: Column({
                                width: '100%',
                                maxWidth: 1200,
                                margin: '0 auto',
                                gap: 24,
                                alignItems: 'stretch',
                                children: [cardsHost, footerHost]
                            })
                        })
                    ]
                }),
                stackPosition(fabHost, { position: 'stack', right: 24, bottom: 24 })
            ]
        })
    });
};

export default ProjectsScreen;
