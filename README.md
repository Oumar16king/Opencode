<p align="center">
  <a href="https://opencode.ai">
    <picture>
      <source srcset=".github/assets/logo-ornate-dark.svg" media="(prefers-color-scheme: dark)">
      <source srcset=".github/assets/logo-ornate-light.svg" media="(prefers-color-scheme: light)">
      <img src=".github/assets/logo-ornate-light.svg" alt="Vantix Code logo">
    </picture>
  </a>
</p>
<p align="center">The open source AI coding agent for Termux (Android), by VANTIX.</p>

---

### Installation

```bash
# Termux (Android)
pkg install git bun gh ripgrep
git clone <your-vantix-code-repository-url>
cd vantix-code
bun install
bun run dev
```

Other package managers (from the original OpenCode layout):

```bash
npm i -g @opencode/cli@latest      # or bun/pnpm/yarn
```

> [!TIP]
> Remove versions older than 0.1.x before installing.

### Mini-app web mobile

Une mini-app web tactile (sans étape de build) est fournie dans [`web/`](./web) :
liste des sessions, conversation avec l'agent, envoi de messages — pensée pour le
navigateur du téléphone.

```bash
# Terminal 1 (serveur) :
vantix-code serve --port 4096

# Terminal 2 (servir la mini-app) :
cd web && python3 -m http.server 8080
# puis ouvre http://127.0.0.1:8080 dans le navigateur,
# et renseigne l'URL du serveur (http://127.0.0.1:4096) dans les réglages (⚙).
```

### Limites connues sous Termux

- Les terminaux persistants (PTY natifs `node-pty`/`bun-pty`) reposent sur des
  binaires précompilés glibc : ils peuvent ne pas fonctionner sur Android
  (Bionic). Le shell normal de l'agent (commandes via le shell) n'est pas affecté.
- La recherche de code utilise le `rg` installé via `pkg install ripgrep`
  (détecté dans le PATH) plutôt que le binaire glibc téléchargé.
- L'UI web « Rune » d'origine n'est pas incluse (build headless) : utilise la
  mini-app web mobile de [`web/`](./web) ou le TUI via `bun run dev:vite`.

### Agents

Vantix Code includes two built-in agents you can switch between with the `Tab` key.

- **build** - Default, full-access agent for development work
- **plan** - Read-only agent for analysis and code exploration
  - Denies file edits by default
  - Asks permission before running bash commands
  - Ideal for exploring unfamiliar codebases or planning changes

Also included is a **general** subagent for complex searches and multistep tasks.
This is used internally and can be invoked using `@general` in messages.

### Documentation

For more info on how to configure Vantix Code, see the configuration and docs in this repository.

### Contributing

If you're interested in contributing to Vantix Code, please read our [contributing docs](./CONTRIBUTING.md) before submitting a pull request.

### Building on Vantix Code

If you are working on a project that's related to Vantix Code and is using "vantix-code" as part of its name, for example "vantix-code-dashboard" or "vantix-code-mobile", please add a note to your README to clarify that it is not built by the VANTIX team and is not affiliated with us in any way.
