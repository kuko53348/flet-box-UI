# FletBox GGUF dentro de Pi

- What: el GGUF afinado (Qwen2.5-Coder-3B LoRA de Unsloth, checkpoint 1586) se usa en Pi con el proveedor `fletboxpi` → proxy local `~/.pi/agent/bin/fletbox-pi-proxy.py` en `127.0.0.1:8092/v1` → modelo Ollama `fletbox-pi`.
- Why: Pi apila su system prompt y marcadores `<acp ...>m00001</acp>`; con el prompt de entrenamiento eso daba JSX, hex y artefactos de compresión. El proxy entrega un único system prompt corregido (rem, `useState` de 2 valores, `colors.onPrimary`, sin `<code>`) y limpia los marcadores.
- How to apply: en Pi, `/model` → `fletboxpi / fletbox-pi`, o `pi -p --provider fletboxpi --model fletbox-pi "..."`. `/fletboxpi start|stop|status|log` gestiona el proxy; la extensión `fletbox-pi.ts` lo arranca sola. No reentrenar solo por los prompts: el checkpoint 1586 ya responde bien con este prompt único.
