// Vantix Code — mini-app web mobile (zéro build, vanilla JS).
// Parle à l'API du serveur Vantix Code :
//   GET  /api/session                              -> { data: Session[] }
//   POST /api/session  { title?, location? }       -> { data: Session }
//   GET  /api/session/:id/message?order=asc        -> { data: Message[] }
//   POST /api/session/:id/prompt { text }          -> message en file
//   POST /api/experimental/session/:id/wait        -> attend la fin du tour
// La portée (location) se donne via l'en-tête x-opencode-directory,
// comme le fait le client officiel (voir packages/server/src/location.ts).

const STORE_KEY = "vantix-code-web-settings";
const state = {
  settings: loadSettings(),
  session: null,
  waiting: false,
};

const $ = (id) => document.getElementById(id);
const els = {
  settingsPanel: $("settingsPanel"),
  serverUrl: $("serverUrl"),
  directory: $("directory"),
  password: $("password"),
  errorBox: $("errorBox"),
  sessionsView: $("sessionsView"),
  chatView: $("chatView"),
  sessionList: $("sessionList"),
  sessionsEmpty: $("sessionsEmpty"),
  messages: $("messages"),
  promptForm: $("promptForm"),
  promptInput: $("promptInput"),
  sendBtn: $("sendBtn"),
  backBtn: $("backBtn"),
  sessionTitle: $("sessionTitle"),
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // stockage indisponible (navigation privée…) : on continue sans persistance
  }
  return { url: "http://127.0.0.1:4096", directory: "", password: "" };
}

function saveSettings() {
  state.settings = {
    url: els.serverUrl.value.trim().replace(/\/$/, "") || "http://127.0.0.1:4096",
    directory: els.directory.value.trim(),
    password: els.password.value,
  };
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state.settings));
  } catch {
    // idem : la session en cours reste utilisable
  }
}

function showError(message) {
  if (!message) {
    els.errorBox.hidden = true;
    els.errorBox.textContent = "";
    return;
  }
  els.errorBox.hidden = false;
  els.errorBox.textContent = message;
}

async function api(path, options = {}) {
  const { url, directory, password } = state.settings;
  const headers = { Accept: "application/json", ...(options.headers || {}) };
  if (directory) headers["x-opencode-directory"] = encodeURIComponent(directory);
  if (password) headers.Authorization = "Basic " + btoa("opencode:" + password);
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(url + path, {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error) {
    throw new Error(
      "Impossible de joindre le serveur (" + url + "). " +
        "Vérifie qu'il tourne : vantix-code serve --port 4096",
    );
  }
  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = body?.message || body?.error?.message || JSON.stringify(body);
    } catch {
      detail = await response.text().catch(() => "");
    }
    throw new Error("Erreur " + response.status + (detail ? " : " + detail : ""));
  }
  if (response.status === 204) return undefined;
  const body = await response.json().catch(() => undefined);
  return body?.data !== undefined ? body.data : body;
}

function textNode(text) {
  const span = document.createElement("span");
  span.textContent = text;
  return span;
}

function renderMessage(message) {
  const wrap = document.createElement("div");

  if (message.type === "user") {
    wrap.className = "msg user";
    wrap.appendChild(textNode(message.text || ""));
    return [wrap];
  }

  if (message.type === "assistant") {
    const bubbles = [];
    for (const part of message.content || []) {
      if (part.type === "text" && part.text) {
        const bubble = document.createElement("div");
        bubble.className = "msg assistant";
        bubble.appendChild(textNode(part.text));
        bubbles.push(bubble);
      } else if (part.type === "tool") {
        const bubble = document.createElement("div");
        bubble.className = "msg tool";
        const status = part.state?.status || (part.executed ? "terminé" : "en cours");
        bubble.appendChild(textNode("⚙ " + part.name + " — " + status));
        bubbles.push(bubble);
      } else if (part.type === "reasoning" && part.text) {
        const details = document.createElement("details");
        details.className = "msg assistant";
        const summary = document.createElement("summary");
        summary.textContent = "Raisonnement";
        details.appendChild(summary);
        details.appendChild(textNode(part.text));
        bubbles.push(details);
      }
    }
    if (message.error) {
      const bubble = document.createElement("div");
      bubble.className = "msg tool";
      bubble.appendChild(textNode("Erreur : " + (message.error.message || JSON.stringify(message.error))));
      bubbles.push(bubble);
    }
    return bubbles;
  }

  return [];
}

async function loadMessages() {
  if (!state.session) return;
  const messages = await api("/api/session/" + encodeURIComponent(state.session.id) + "/message?order=asc&limit=100");
  els.messages.replaceChildren();
  for (const message of Array.isArray(messages) ? messages : []) {
    for (const node of renderMessage(message)) els.messages.appendChild(node);
  }
  els.messages.scrollTop = els.messages.scrollHeight;
}

async function loadSessions() {
  showError("");
  const sessions = await api("/api/session");
  const list = Array.isArray(sessions) ? sessions : [];
  els.sessionList.replaceChildren();
  els.sessionsEmpty.hidden = list.length > 0;
  for (const session of list) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    const title = document.createElement("span");
    title.textContent = session.title || "Session sans titre";
    const sub = document.createElement("span");
    sub.className = "sub";
    sub.textContent = session.location?.directory || session.id || "";
    button.append(title, sub);
    button.addEventListener("click", () => openSession(session));
    item.appendChild(button);
    els.sessionList.appendChild(item);
  }
}

function openSession(session) {
  state.session = session;
  els.sessionTitle.textContent = session.title || "Session sans titre";
  els.sessionsView.hidden = true;
  els.chatView.hidden = false;
  els.backBtn.hidden = false;
  showError("");
  loadMessages().catch((error) => showError(error.message));
  els.promptInput.focus();
}

function closeSession() {
  state.session = null;
  els.sessionTitle.textContent = "Sessions";
  els.chatView.hidden = true;
  els.sessionsView.hidden = false;
  els.backBtn.hidden = true;
  loadSessions().catch((error) => showError(error.message));
}

async function createSession() {
  showError("");
  const body = {};
  if (state.settings.directory) body.location = { directory: state.settings.directory };
  const session = await api("/api/session", { method: "POST", body });
  openSession(session);
}

async function sendPrompt(text) {
  if (!state.session || state.waiting) return;
  state.waiting = true;
  els.sendBtn.disabled = true;
  try {
    await api("/api/session/" + encodeURIComponent(state.session.id) + "/prompt", {
      method: "POST",
      body: { text },
    });
    // Attend la fin du tour de l'agent (plafonné côté client), puis recharge.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 180000);
    try {
      await api("/api/experimental/session/" + encodeURIComponent(state.session.id) + "/wait", {
        method: "POST",
        signal: controller.signal,
      });
    } catch {
      // timeout ou interruption : on recharge quand même l'état courant
    } finally {
      clearTimeout(timer);
    }
    await loadMessages();
  } finally {
    state.waiting = false;
    els.sendBtn.disabled = false;
  }
}

function initSettingsForm() {
  els.serverUrl.value = state.settings.url;
  els.directory.value = state.settings.directory;
  els.password.value = state.settings.password;
  $("settingsBtn").addEventListener("click", () => {
    els.settingsPanel.hidden = !els.settingsPanel.hidden;
  });
  $("saveSettingsBtn").addEventListener("click", () => {
    saveSettings();
    els.settingsPanel.hidden = true;
    showError("");
    if (state.session) {
      loadMessages().catch((error) => showError(error.message));
    } else {
      loadSessions().catch((error) => showError(error.message));
    }
  });
}

function init() {
  initSettingsForm();
  $("newSessionBtn").addEventListener("click", () => {
    createSession().catch((error) => showError(error.message));
  });
  els.backBtn.addEventListener("click", closeSession);
  els.promptForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = els.promptInput.value.trim();
    if (!text) return;
    els.promptInput.value = "";
    sendPrompt(text).catch((error) => showError(error.message));
  });
  loadSessions().catch((error) => {
    showError(error.message);
    els.settingsPanel.hidden = false;
  });
}

init();
