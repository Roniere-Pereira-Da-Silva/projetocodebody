import JSZip from 'jszip';

export type ExtensionGoogleSurface =
  | 'gemini'
  | 'drive'
  | 'classroom'
  | 'docs'
  | 'calendar'
  | 'meet';

export type ExtensionDefaultTab =
  | 'home'
  | 'timetable'
  | 'gemini'
  | 'building'
  | 'interland';

export interface ChromeExtensionConfig {
  appUrl: string;
  extensionName: string;
  defaultTab: ExtensionDefaultTab;
  enabledSurfaces: Record<ExtensionGoogleSurface, boolean>;
  enableFloatingLauncher: boolean;
  enableGeminiContextMenu: boolean;
}

export const DEFAULT_CHROME_EXTENSION_CONFIG: ChromeExtensionConfig = {
  appUrl: 'https://ais-pre-mj3gqlxpy2qbse2ibp346d-212552110546.us-east5.run.app',
  extensionName: 'Codebody — Extensão Escolar Google',
  defaultTab: 'home',
  enabledSurfaces: {
    gemini: true,
    drive: true,
    classroom: true,
    docs: true,
    calendar: true,
    meet: true,
  },
  enableFloatingLauncher: true,
  enableGeminiContextMenu: true,
};

export interface GoogleSurfaceSpec {
  id: ExtensionGoogleSurface;
  label: string;
  description: string;
  patterns: string[];
}

export const GOOGLE_SURFACE_SPECS: GoogleSurfaceSpec[] = [
  {
    id: 'gemini',
    label: 'Google Gemini (sem API)',
    description:
      'Integra o Codebody direto no seu gemini.google.com para enviar contexto das turmas e horários sem custo de API.',
    patterns: ['https://gemini.google.com/*'],
  },
  {
    id: 'drive',
    label: 'Google Drive',
    description: 'Botão lateral e sincronização do banco de dados gratuito no Drive.',
    patterns: ['https://drive.google.com/*'],
  },
  {
    id: 'classroom',
    label: 'Google Sala de Aula',
    description: 'Acesse horários, atividades e notas ao lado das turmas do Classroom.',
    patterns: ['https://classroom.google.com/*'],
  },
  {
    id: 'docs',
    label: 'Docs, Planilhas e Forms',
    description: 'Envie planos e exporte grades para o Google Docs e Planilhas sem sair da aba.',
    patterns: ['https://docs.google.com/*'],
  },
  {
    id: 'calendar',
    label: 'Google Agenda',
    description: 'Consulte a Central de Horários enquanto organiza sua semana.',
    patterns: ['https://calendar.google.com/*'],
  },
  {
    id: 'meet',
    label: 'Google Meet',
    description: 'Painel rápido de chamada, horários e tarefas durante aulas online.',
    patterns: ['https://meet.google.com/*'],
  },
];

export function normalizeAppUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return DEFAULT_CHROME_EXTENSION_CONFIG.appUrl;
  }
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    return parsed.origin;
  } catch {
    return DEFAULT_CHROME_EXTENSION_CONFIG.appUrl;
  }
}

export function getSelectedHostPatterns(
  enabledSurfaces: Record<ExtensionGoogleSurface, boolean>
): string[] {
  const patterns: string[] = [];
  for (const spec of GOOGLE_SURFACE_SPECS) {
    if (enabledSurfaces[spec.id]) {
      patterns.push(...spec.patterns);
    }
  }
  return patterns.length > 0 ? patterns : ['https://drive.google.com/*'];
}

export function buildExtensionManifest(config: ChromeExtensionConfig) {
  const normalizedOrigin = normalizeAppUrl(config.appUrl);
  const hostPatterns = getSelectedHostPatterns(config.enabledSurfaces);
  const permissions = ['sidePanel', 'storage', 'activeTab', 'tabs'];
  if (config.enableGeminiContextMenu) {
    permissions.push('contextMenus');
  }

  const manifest: Record<string, unknown> = {
    manifest_version: 3,
    name: config.extensionName.trim() || DEFAULT_CHROME_EXTENSION_CONFIG.extensionName,
    short_name: 'Codebody',
    version: '1.0.0',
    description:
      'Plataforma escolar Codebody integrada ao Google Chrome: Central de Horários, Assistente Gemini, Google Drive DB, Meu Prédio 3D e Interland.',
    permissions,
    host_permissions: [...hostPatterns, `${normalizedOrigin}/*`],
    icons: {
      '16': 'icons/icon-16.png',
      '48': 'icons/icon-48.png',
      '128': 'icons/icon-128.png',
    },
    action: {
      default_title: 'Codebody — Painel Escolar',
      default_popup: 'popup.html',
      default_icon: {
        '16': 'icons/icon-16.png',
        '48': 'icons/icon-48.png',
        '128': 'icons/icon-128.png',
      },
    },
    side_panel: {
      default_path: 'sidepanel.html',
    },
    background: {
      service_worker: 'background.js',
    },
    commands: {
      'open-codebody-sidepanel': {
        suggested_key: {
          default: 'Ctrl+Shift+Y',
          mac: 'Command+Shift+Y',
        },
        description: 'Abrir o painel lateral do Codebody',
      },
    },
  };

  if (config.enableFloatingLauncher) {
    manifest.content_scripts = [
      {
        matches: hostPatterns,
        js: ['content-google.js'],
        css: ['content-google.css'],
        run_at: 'document_idle',
      },
    ];
  }

  return manifest;
}

function buildBackgroundJs(config: ChromeExtensionConfig): string {
  const normalizedOrigin = normalizeAppUrl(config.appUrl);
  const defaultTab = config.defaultTab;

  return `// Codebody — Background Service Worker (Manifest V3)
const DEFAULT_APP_URL = ${JSON.stringify(normalizedOrigin)};
const DEFAULT_TAB = ${JSON.stringify(defaultTab)};
const CONTEXT_MENU_ID = 'codebody-send-to-gemini';

chrome.runtime.onInstalled.addListener(async () => {
  const stored = await chrome.storage.sync.get(['appUrl', 'defaultTab']);
  if (!stored.appUrl) {
    await chrome.storage.sync.set({
      appUrl: DEFAULT_APP_URL,
      defaultTab: DEFAULT_TAB,
    });
  }

  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    try {
      await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
    } catch {
      // Ignored on older Chrome builds
    }
  }

  ${
    config.enableGeminiContextMenu
      ? `if (chrome.contextMenus) {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: CONTEXT_MENU_ID,
        title: 'Perguntar ao Assistente Gemini (Codebody)',
        contexts: ['selection'],
      });
    });
  }`
      : '// Menu de contexto Gemini desativado na configuração'
  }
});

async function openSidePanelForTab(tab, tabKey, promptText) {
  if (!tab || typeof tab.windowId !== 'number') return;

  await chrome.storage.local.set({
    pendingTab: tabKey || DEFAULT_TAB,
    pendingContextUrl: tab.url || '',
    pendingPrompt: promptText || '',
    pendingUpdatedAt: Date.now(),
  });

  if (chrome.sidePanel && chrome.sidePanel.open) {
    try {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    } catch {
      // Fallback: open standalone panel tab if sidePanel API is unavailable
      const { appUrl } = await chrome.storage.sync.get(['appUrl']);
      const base = appUrl || DEFAULT_APP_URL;
      const target = \`\${base}/extension-panel/?tab=\${encodeURIComponent(tabKey || DEFAULT_TAB)}\`;
      chrome.tabs.create({ url: target });
    }
  }
}

if (chrome.contextMenus) {
  chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === CONTEXT_MENU_ID) {
      await openSidePanelForTab(tab, 'gemini', info.selectionText || '');
    }
  });
}

if (chrome.commands) {
  chrome.commands.onCommand.addListener(async (command) => {
    if (command === 'open-codebody-sidepanel') {
      const [activeTab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      await openSidePanelForTab(activeTab, DEFAULT_TAB, '');
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== 'object') return false;

  if (message.type === 'CODEBODY_OPEN_SIDEPANEL') {
    const targetTab = sender.tab || message.tab;
    openSidePanelForTab(targetTab, message.tabKey || DEFAULT_TAB, message.prompt || '')
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (message.type === 'CODEBODY_PUSH_GEMINI_REPLY') {
    (async () => {
      const { appUrl } = await chrome.storage.sync.get(['appUrl']);
      const base = String(appUrl || DEFAULT_APP_URL).replace(/\/+$/, '');
      const content = String(message.content || '').trim();
      if (!content) {
        sendResponse({ ok: false, error: 'Nenhuma resposta encontrada para enviar.' });
        return;
      }

      const response = await fetch(\`\${base}/api/gemini/inbox/\`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: message.title || undefined,
          content,
          prompt: message.prompt || undefined,
          source: 'chrome-extension',
          sourceUrl: sender.tab?.url || message.sourceUrl || 'https://gemini.google.com/',
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        sendResponse({
          ok: false,
          error: payload.error || \`Erro HTTP \${response.status}\`,
        });
        return;
      }

      sendResponse({ ok: true, item: payload.item });
    })().catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  return false;
});
`;
}

function buildSidepanelHtml(config: ChromeExtensionConfig): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${config.extensionName}</title>
    <link rel="stylesheet" href="sidepanel.css" />
  </head>
  <body>
    <header class="cb-topbar">
      <div class="cb-brand">
        <img src="icons/icon-48.png" alt="Codebody" class="cb-logo" />
        <div>
          <h1>Codebody</h1>
          <p id="cb-context-label">Extensão Google Chrome</p>
        </div>
      </div>
      <div class="cb-actions">
        <button id="cb-open-full" type="button" title="Abrir em tela cheia">Abrir Aba</button>
        <button id="cb-toggle-settings" type="button" title="Configurar URL">URL</button>
      </div>
    </header>

    <nav class="cb-nav" aria-label="Atalhos Codebody">
      <button type="button" class="cb-tab active" data-tab="home">Painel</button>
      <button type="button" class="cb-tab" data-tab="timetable">Horários</button>
      <button type="button" class="cb-tab" data-tab="gemini">Gemini</button>
      <button type="button" class="cb-tab" data-tab="building">Prédio 3D</button>
      <button type="button" class="cb-tab" data-tab="interland">Interland</button>
    </nav>

    <section id="cb-settings" class="cb-settings hidden" aria-label="Configuração do servidor">
      <label for="cb-url-input">URL do aplicativo Codebody</label>
      <div class="cb-settings-row">
        <input id="cb-url-input" type="url" placeholder="https://seu-codebody.run.app" />
        <button id="cb-save-url" type="button">Salvar</button>
      </div>
    </section>

    <main class="cb-frame-wrap">
      <iframe
        id="cb-app-frame"
        title="Codebody Painel Lateral"
        allow="clipboard-write; microphone"
      ></iframe>
    </main>

    <script src="sidepanel.js"></script>
  </body>
</html>
`;
}

function buildSidepanelCss(): string {
  return `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html,
body {
  height: 100%;
  width: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #f8fafc;
  color: #0f172a;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.cb-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
}

.cb-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.cb-logo {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  flex-shrink: 0;
}

.cb-brand h1 {
  font-size: 13px;
  font-weight: 700;
  line-height: 1.2;
}

.cb-brand p {
  font-size: 11px;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cb-actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.cb-actions button {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #1e293b;
  font-size: 11px;
  font-weight: 600;
  padding: 5px 8px;
  border-radius: 6px;
  cursor: pointer;
}

.cb-actions button:hover {
  background: #f1f5f9;
}

.cb-nav {
  display: flex;
  gap: 4px;
  padding: 6px 8px;
  background: #f1f5f9;
  border-bottom: 1px solid #e2e8f0;
  overflow-x: auto;
}

.cb-tab {
  border: none;
  background: transparent;
  color: #475569;
  font-size: 11px;
  font-weight: 600;
  padding: 5px 9px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
}

.cb-tab.active {
  background: #1d4ed8;
  color: #ffffff;
}

.cb-settings {
  padding: 10px 12px;
  background: #eff6ff;
  border-bottom: 1px solid #bfdbfe;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.cb-settings.hidden {
  display: none;
}

.cb-settings label {
  font-size: 11px;
  font-weight: 600;
  color: #1e3a8a;
}

.cb-settings-row {
  display: flex;
  gap: 6px;
}

.cb-settings-row input {
  flex: 1;
  border: 1px solid #93c5fd;
  border-radius: 6px;
  padding: 6px 8px;
  font-size: 12px;
  background: #ffffff;
}

.cb-settings-row button {
  border: none;
  background: #1d4ed8;
  color: #ffffff;
  border-radius: 6px;
  padding: 6px 10px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.cb-frame-wrap {
  flex: 1;
  width: 100%;
  background: #ffffff;
}

#cb-app-frame {
  width: 100%;
  height: 100%;
  border: none;
  display: block;
}
`;
}

function buildSidepanelJs(config: ChromeExtensionConfig): string {
  const normalizedOrigin = normalizeAppUrl(config.appUrl);
  const defaultTab = config.defaultTab;

  return `const DEFAULT_APP_URL = ${JSON.stringify(normalizedOrigin)};
const DEFAULT_TAB = ${JSON.stringify(defaultTab)};

const frame = document.getElementById('cb-app-frame');
const contextLabel = document.getElementById('cb-context-label');
const settingsBox = document.getElementById('cb-settings');
const urlInput = document.getElementById('cb-url-input');
const tabButtons = Array.from(document.querySelectorAll('.cb-tab'));

let currentAppUrl = DEFAULT_APP_URL;
let currentTabKey = DEFAULT_TAB;
let currentContext = 'chrome';
let currentPrompt = '';

function detectGoogleSurface(url) {
  if (!url) return { key: 'chrome', label: 'Extensão Google Chrome' };
  if (url.includes('gemini.google.com')) return { key: 'gemini', label: 'Google Gemini ativo (sem API)' };
  if (url.includes('classroom.google.com')) return { key: 'classroom', label: 'Google Sala de Aula ativo' };
  if (url.includes('drive.google.com')) return { key: 'drive', label: 'Google Drive ativo' };
  if (url.includes('docs.google.com/spreadsheets')) return { key: 'sheets', label: 'Google Planilhas ativo' };
  if (url.includes('docs.google.com')) return { key: 'docs', label: 'Google Documentos ativo' };
  if (url.includes('calendar.google.com')) return { key: 'calendar', label: 'Google Agenda ativa' };
  if (url.includes('meet.google.com')) return { key: 'meet', label: 'Google Meet ativo' };
  return { key: 'chrome', label: 'Extensão Google Chrome' };
}

function updateActiveTabButton(tabKey) {
  tabButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabKey);
  });
}

function loadPanelFrame() {
  const cleanBase = currentAppUrl.replace(/\\/+$/, '');
  const params = new URLSearchParams({
    tab: currentTabKey,
    context: currentContext,
    source: 'chrome-extension',
  });
  if (currentPrompt) {
    params.set('prompt', currentPrompt.slice(0, 600));
  }
  frame.src = \`\${cleanBase}/extension-panel/?\${params.toString()}\`;
  updateActiveTabButton(currentTabKey);
}

async function initSidePanel() {
  const syncData = await chrome.storage.sync.get(['appUrl', 'defaultTab']);
  const localData = await chrome.storage.local.get([
    'pendingTab',
    'pendingContextUrl',
    'pendingPrompt',
  ]);

  currentAppUrl = (syncData.appUrl || DEFAULT_APP_URL).replace(/\\/+$/, '');
  urlInput.value = currentAppUrl;
  currentTabKey = localData.pendingTab || syncData.defaultTab || DEFAULT_TAB;
  currentPrompt = localData.pendingPrompt || '';

  let activeUrl = localData.pendingContextUrl || '';
  if (!activeUrl && chrome.tabs) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    activeUrl = tab?.url || '';
  }
  const surface = detectGoogleSurface(activeUrl);
  currentContext = surface.key;
  contextLabel.textContent = surface.label;

  await chrome.storage.local.remove(['pendingPrompt']);
  loadPanelFrame();
}

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentTabKey = btn.dataset.tab || DEFAULT_TAB;
    currentPrompt = '';
    loadPanelFrame();
  });
});

document.getElementById('cb-toggle-settings').addEventListener('click', () => {
  settingsBox.classList.toggle('hidden');
});

document.getElementById('cb-save-url').addEventListener('click', async () => {
  const raw = urlInput.value.trim();
  if (!raw) return;
  const normalized = /^https?:\\/\\//i.test(raw) ? raw : \`https://\${raw}\`;
  currentAppUrl = normalized.replace(/\\/+$/, '');
  await chrome.storage.sync.set({ appUrl: currentAppUrl });
  settingsBox.classList.add('hidden');
  loadPanelFrame();
});

document.getElementById('cb-open-full').addEventListener('click', () => {
  const routeMap = {
    home: '/dashboard/',
    timetable: '/dashboard/timetable/',
    gemini: '/dashboard/gemini/',
    building: '/dashboard/my-building/',
    interland: '/dashboard/interland/',
  };
  const path = routeMap[currentTabKey] || '/dashboard/';
  chrome.tabs.create({ url: \`\${currentAppUrl}\${path}\` });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.pendingUpdatedAt) {
    initSidePanel();
  }
});

initSidePanel();
`;
}

function buildPopupHtml(config: ChromeExtensionConfig): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${config.extensionName}</title>
    <link rel="stylesheet" href="popup.css" />
  </head>
  <body>
    <header class="header">
      <img src="icons/icon-48.png" alt="Codebody" class="logo" />
      <div>
        <h1>Codebody Escolar</h1>
        <p id="surface-status">Pronto para Google Workspace</p>
      </div>
    </header>

    <main class="body">
      <button id="btn-open-sidepanel" type="button" class="primary-btn">
        Abrir Painel Lateral (Side Panel)
      </button>

      <div class="grid">
        <button type="button" class="tile" data-route="/dashboard/timetable/" data-tab="timetable">
          <strong>Central de Horários</strong>
          <span>Mapa mental e Trello</span>
        </button>
        <button type="button" class="tile" data-route="/dashboard/gemini/" data-tab="gemini">
          <strong>Assistente Gemini</strong>
          <span>IA pedagógica</span>
        </button>
        <button type="button" class="tile" data-route="/dashboard/my-building/" data-tab="building">
          <strong>Meu Prédio 3D</strong>
          <span>Evolução do aluno</span>
        </button>
        <button type="button" class="tile" data-route="/dashboard/interland/" data-tab="interland">
          <strong>Interland</strong>
          <span>Cidadania digital</span>
        </button>
      </div>

      <div class="url-box">
        <label for="popup-url">Endereço da escola / plataforma</label>
        <div class="url-row">
          <input id="popup-url" type="url" />
          <button id="popup-save-url" type="button">Salvar</button>
        </div>
      </div>
    </main>

    <script src="popup.js"></script>
  </body>
</html>
`;
}

function buildPopupCss(): string {
  return `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  width: 340px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #f8fafc;
  color: #0f172a;
}

.header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
}

.logo {
  width: 32px;
  height: 32px;
  border-radius: 8px;
}

.header h1 {
  font-size: 14px;
  font-weight: 700;
}

.header p {
  font-size: 11px;
  color: #64748b;
  margin-top: 2px;
}

.body {
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.primary-btn {
  width: 100%;
  border: none;
  background: #1d4ed8;
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  padding: 10px 12px;
  border-radius: 9px;
  cursor: pointer;
}

.primary-btn:hover {
  background: #1e40af;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.tile {
  text-align: left;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  border-radius: 9px;
  padding: 10px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.tile:hover {
  border-color: #1d4ed8;
  background: #eff6ff;
}

.tile strong {
  font-size: 12px;
  color: #0f172a;
}

.tile span {
  font-size: 10px;
  color: #64748b;
}

.url-box {
  border-top: 1px solid #e2e8f0;
  padding-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.url-box label {
  font-size: 11px;
  font-weight: 600;
  color: #475569;
}

.url-row {
  display: flex;
  gap: 6px;
}

.url-row input {
  flex: 1;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 6px 8px;
  font-size: 11px;
  background: #ffffff;
}

.url-row button {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #0f172a;
  font-size: 11px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 6px;
  cursor: pointer;
}
`;
}

function buildPopupJs(config: ChromeExtensionConfig): string {
  const normalizedOrigin = normalizeAppUrl(config.appUrl);

  return `const DEFAULT_APP_URL = ${JSON.stringify(normalizedOrigin)};

const statusEl = document.getElementById('surface-status');
const urlInput = document.getElementById('popup-url');
let currentAppUrl = DEFAULT_APP_URL;

async function initPopup() {
  const stored = await chrome.storage.sync.get(['appUrl']);
  currentAppUrl = (stored.appUrl || DEFAULT_APP_URL).replace(/\\/+$/, '');
  urlInput.value = currentAppUrl;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url || '';
  if (url.includes('gemini.google.com')) statusEl.textContent = 'Google Gemini detectado (integração direta)';
  else if (url.includes('classroom.google.com')) statusEl.textContent = 'Google Sala de Aula detectado';
  else if (url.includes('drive.google.com')) statusEl.textContent = 'Google Drive detectado';
  else if (url.includes('docs.google.com')) statusEl.textContent = 'Google Docs / Planilhas detectado';
  else if (url.includes('calendar.google.com')) statusEl.textContent = 'Google Agenda detectada';
  else if (url.includes('meet.google.com')) statusEl.textContent = 'Google Meet detectado';
}

document.getElementById('btn-open-sidepanel').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.runtime.sendMessage({ type: 'CODEBODY_OPEN_SIDEPANEL', tab, tabKey: 'home' }, () => {
    window.close();
  });
});

document.querySelectorAll('.tile').forEach((tile) => {
  tile.addEventListener('click', async () => {
    const tabKey = tile.dataset.tab || 'home';
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    chrome.runtime.sendMessage({ type: 'CODEBODY_OPEN_SIDEPANEL', tab, tabKey }, () => {
      window.close();
    });
  });
});

document.getElementById('popup-save-url').addEventListener('click', async () => {
  const raw = urlInput.value.trim();
  if (!raw) return;
  const normalized = /^https?:\\/\\//i.test(raw) ? raw : \`https://\${raw}\`;
  currentAppUrl = normalized.replace(/\\/+$/, '');
  await chrome.storage.sync.set({ appUrl: currentAppUrl });
  statusEl.textContent = 'Endereço salvo com sucesso!';
});

initPopup();
`;
}

function buildContentGoogleJs(): string {
  return `// Codebody — Botão rápido e captura automática de respostas no Google Gemini, Drive, Classroom, Docs, Planilhas e Meet
(function injectCodebodyLauncher() {
  if (document.getElementById('codebody-google-launcher')) return;

  const isGeminiWeb = window.location.hostname.includes('gemini.google.com');

  function extractLatestGeminiReply() {
    const selected = window.getSelection ? window.getSelection().toString().trim() : '';
    if (selected.length >= 12) {
      return selected;
    }

    const selectors = [
      'model-response .markdown',
      'model-response message-content',
      '.model-response-text',
      '[data-message-author-role="model"]',
      'message-content .markdown',
    ];

    for (const sel of selectors) {
      const nodes = Array.from(document.querySelectorAll(sel));
      for (let i = nodes.length - 1; i >= 0; i -= 1) {
        const text = (nodes[i].innerText || nodes[i].textContent || '').trim();
        if (text.length >= 12) {
          return text;
        }
      }
    }
    return '';
  }

  const dock = document.createElement('div');
  dock.id = 'codebody-google-dock';

  if (isGeminiWeb) {
    const pushBtn = document.createElement('button');
    pushBtn.id = 'codebody-send-reply-btn';
    pushBtn.type = 'button';
    pushBtn.setAttribute('aria-label', 'Enviar última resposta do Gemini diretamente para o Codebody');
    pushBtn.innerHTML = '<span class="cb-send-icon">↗</span><span class="cb-send-text">Enviar resposta ao Codebody</span>';

    pushBtn.addEventListener('click', () => {
      const content = extractLatestGeminiReply();
      const labelEl = pushBtn.querySelector('.cb-send-text');
      if (!content) {
        if (labelEl) labelEl.textContent = 'Selecione ou gere uma resposta';
        setTimeout(() => {
          if (labelEl) labelEl.textContent = 'Enviar resposta ao Codebody';
        }, 2200);
        return;
      }

      pushBtn.disabled = true;
      if (labelEl) labelEl.textContent = 'Enviando ao Codebody...';

      chrome.runtime.sendMessage(
        {
          type: 'CODEBODY_PUSH_GEMINI_REPLY',
          content,
          sourceUrl: window.location.href,
        },
        (res) => {
          pushBtn.disabled = false;
          if (res && res.ok) {
            pushBtn.classList.add('cb-sent');
            if (labelEl) labelEl.textContent = 'Enviado ao Codebody ✓';
            setTimeout(() => {
              pushBtn.classList.remove('cb-sent');
              if (labelEl) labelEl.textContent = 'Enviar resposta ao Codebody';
            }, 2600);
          } else {
            if (labelEl) labelEl.textContent = 'Erro — confira a URL do app';
            setTimeout(() => {
              if (labelEl) labelEl.textContent = 'Enviar resposta ao Codebody';
            }, 2800);
          }
        }
      );
    });

    dock.appendChild(pushBtn);
  }

  const btn = document.createElement('button');
  btn.id = 'codebody-google-launcher';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Abrir painel lateral do Codebody');
  btn.innerHTML = isGeminiWeb
    ? '<span class="cb-launcher-dot"></span><span class="cb-launcher-text">Codebody no Gemini</span>'
    : '<span class="cb-launcher-dot"></span><span class="cb-launcher-text">Codebody</span>';

  btn.addEventListener('click', () => {
    chrome.runtime.sendMessage({
      type: 'CODEBODY_OPEN_SIDEPANEL',
      tabKey: isGeminiWeb ? 'gemini' : 'home',
    });
  });

  dock.appendChild(btn);
  document.body.appendChild(dock);

  // Bridge: permite inserir prompts escolares diretamente na caixa do Gemini Web sem API
  if (isGeminiWeb && typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === 'CODEBODY_INJECT_GEMINI_PROMPT' && typeof msg.prompt === 'string') {
        const editor =
          document.querySelector('rich-textarea [contenteditable="true"]') ||
          document.querySelector('div[contenteditable="true"][role="textbox"]') ||
          document.querySelector('textarea');
        if (editor) {
          editor.focus();
          if (editor.tagName === 'TEXTAREA') {
            editor.value = msg.prompt;
            editor.dispatchEvent(new Event('input', { bubbles: true }));
          } else {
            editor.textContent = msg.prompt;
            editor.dispatchEvent(new InputEvent('input', { bubbles: true, data: msg.prompt }));
          }
          sendResponse({ ok: true });
        } else {
          sendResponse({ ok: false });
        }
      }
    });
  }
})();
`;
}

function buildContentGoogleCss(): string {
  return `#codebody-google-dock {
  position: fixed;
  right: 16px;
  bottom: 20px;
  z-index: 2147483000;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

#codebody-google-launcher,
#codebody-send-reply-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  border-radius: 999px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.01em;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.25);
  cursor: pointer;
  transition: transform 0.15s ease, background 0.15s ease;
}

#codebody-google-launcher {
  border: 1px solid rgba(29, 78, 216, 0.35);
  background: #0f172a;
  color: #ffffff;
}

#codebody-google-launcher:hover {
  transform: translateY(-2px);
  background: #1d4ed8;
}

#codebody-google-launcher .cb-launcher-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #60a5fa;
}

#codebody-send-reply-btn {
  border: 1px solid rgba(29, 78, 216, 0.45);
  background: #1d4ed8;
  color: #ffffff;
}

#codebody-send-reply-btn:hover {
  transform: translateY(-2px);
  background: #1e40af;
}

#codebody-send-reply-btn.cb-sent {
  background: #047857;
  border-color: rgba(4, 120, 87, 0.5);
}

#codebody-send-reply-btn:disabled {
  opacity: 0.7;
  cursor: wait;
}
`;
}

function buildExtensionReadme(config: ChromeExtensionConfig): string {
  const normalizedOrigin = normalizeAppUrl(config.appUrl);
  return `# ${config.extensionName}

Pacote completo de Extensão do Google Chrome (Manifest V3) para usar o **Codebody** lado a lado com Google Drive, Google Sala de Aula, Documentos, Planilhas, Agenda e Meet.

## Como instalar no Google Chrome ou Chromebook (Modo Desenvolvedor)

1. Descompacte o arquivo \`codebody-chrome-extension.zip\` em uma pasta no seu computador.
2. Abra o Google Chrome e digite \`chrome://extensions\` na barra de endereços.
3. Ative a chave **Modo do desenvolvedor** no canto superior direito.
4. Clique em **Carregar sem compactação** e selecione a pasta descompactada (a que contém \`manifest.json\`).
5. Fixe o ícone do **Codebody** na barra do Chrome ou use o atalho \`Ctrl+Shift+Y\` (\`Cmd+Shift+Y\` no Mac) para abrir o Painel Lateral em qualquer aba do Google!

## URL configurada

- Aplicativo conectado: \`${normalizedOrigin}\`
- Você pode alterar essa URL a qualquer momento clicando no botão **URL** dentro do Painel Lateral ou no Popup da extensão.

## Publicação na Chrome Web Store (para escolas e redes)

Este pacote já segue 100% o padrão **Manifest V3** exigido pela Chrome Web Store e pode ser enviado diretamente pelo Chrome Web Store Developer Dashboard ou distribuído pela política do Google Admin Console para Chromebooks escolares.
`;
}

// ---------- Pure Cross-Runtime PNG Icon Encoder (Zero Native Dependencies) ----------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let a = 1;
  let b = 0;
  const MOD = 65521;
  for (let i = 0; i < bytes.length; i += 1) {
    a = (a + bytes[i]) % MOD;
    b = (b + a) % MOD;
  }
  return ((b << 16) | a) >>> 0;
}

function writeUInt32BE(target: Uint8Array, offset: number, value: number) {
  target[offset] = (value >>> 24) & 0xff;
  target[offset + 1] = (value >>> 16) & 0xff;
  target[offset + 2] = (value >>> 8) & 0xff;
  target[offset + 3] = value & 0xff;
}

function wrapZlibUncompressed(raw: Uint8Array): Uint8Array {
  const MAX_BLOCK = 65535;
  const blockCount = Math.max(1, Math.ceil(raw.length / MAX_BLOCK));
  const out = new Uint8Array(2 + raw.length + blockCount * 5 + 4);
  let ptr = 0;
  // Zlib header (CMF=0x78, FLG=0x01)
  out[ptr++] = 0x78;
  out[ptr++] = 0x01;

  for (let offset = 0; offset < raw.length; offset += MAX_BLOCK) {
    const len = Math.min(MAX_BLOCK, raw.length - offset);
    const isFinal = offset + len >= raw.length ? 1 : 0;
    const nlen = (~len) & 0xffff;
    out[ptr++] = isFinal;
    out[ptr++] = len & 0xff;
    out[ptr++] = (len >>> 8) & 0xff;
    out[ptr++] = nlen & 0xff;
    out[ptr++] = (nlen >>> 8) & 0xff;
    out.set(raw.subarray(offset, offset + len), ptr);
    ptr += len;
  }

  writeUInt32BE(out, ptr, adler32(raw));
  return out;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  writeUInt32BE(chunk, 0, data.length);
  chunk[4] = type.charCodeAt(0);
  chunk[5] = type.charCodeAt(1);
  chunk[6] = type.charCodeAt(2);
  chunk[7] = type.charCodeAt(3);
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  writeUInt32BE(chunk, 8 + data.length, crc);
  return chunk;
}

/**
 * Procedurally renders a crisp, valid RGBA PNG icon for the Codebody Chrome Extension
 * (rounded navy/cobalt badge with white architectural `< >` mark).
 */
export function generateCodebodyIconPng(size: number): Uint8Array {
  const stride = size * 4 + 1;
  const raw = new Uint8Array(stride * size);
  const radius = size * 0.22;

  for (let y = 0; y < size; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // PNG filter type 0 (None)

    for (let x = 0; x < size; x += 1) {
      const px = rowStart + 1 + x * 4;

      // Signed distance to rounded square badge
      const dx = Math.max(0, Math.abs(x + 0.5 - size / 2) - (size / 2 - radius));
      const dy = Math.max(0, Math.abs(y + 0.5 - size / 2) - (size / 2 - radius));
      const dist = Math.hypot(dx, dy);

      if (dist > radius) {
        raw[px] = 0;
        raw[px + 1] = 0;
        raw[px + 2] = 0;
        raw[px + 3] = 0;
        continue;
      }

      // Rich navy-to-cobalt vertical gradient background (#0f172a -> #1d4ed8)
      const t = y / Math.max(1, size - 1);
      let r = Math.round(15 + t * (29 - 15));
      let g = Math.round(23 + t * (78 - 23));
      let b = Math.round(42 + t * (216 - 42));

      // Normalized coordinates (-1..1) for crisp `< >` Codebody emblem
      const nx = (x + 0.5) / size;
      const ny = (y + 0.5) / size;
      const stroke = Math.max(0.065, 1.35 / size);

      // Left chevron `<` centered around x = 0.34, y = 0.5
      const leftDist =
        ny >= 0.27 && ny <= 0.73
          ? Math.abs(nx - (0.24 + Math.abs(ny - 0.5) * 0.72))
          : 1;
      // Right chevron `>` centered around x = 0.66, y = 0.5
      const rightDist =
        ny >= 0.27 && ny <= 0.73
          ? Math.abs(nx - (0.76 - Math.abs(ny - 0.5) * 0.72))
          : 1;
      // Top cobalt/gold spark dot
      const dotDist = Math.hypot(nx - 0.5, ny - 0.5);

      if (leftDist < stroke || rightDist < stroke) {
        r = 255;
        g = 255;
        b = 255;
      } else if (dotDist < 0.085) {
        r = 96;
        g = 165;
        b = 250;
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = 255;
    }
  }

  const ihdr = new Uint8Array(13);
  writeUInt32BE(ihdr, 0, size);
  writeUInt32BE(ihdr, 4, size);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrChunk = makePngChunk('IHDR', ihdr);
  const idatChunk = makePngChunk('IDAT', wrapZlibUncompressed(raw));
  const iendChunk = makePngChunk('IEND', new Uint8Array(0));

  const png = new Uint8Array(
    signature.length + ihdrChunk.length + idatChunk.length + iendChunk.length
  );
  let pos = 0;
  png.set(signature, pos);
  pos += signature.length;
  png.set(ihdrChunk, pos);
  pos += ihdrChunk.length;
  png.set(idatChunk, pos);
  pos += idatChunk.length;
  png.set(iendChunk, pos);
  return png;
}

export interface ExtensionTextBundle {
  files: Record<string, string>;
  manifest: Record<string, unknown>;
}

export function buildExtensionFilesMap(
  config: ChromeExtensionConfig
): ExtensionTextBundle {
  const manifest = buildExtensionManifest(config);
  const files: Record<string, string> = {
    'manifest.json': `${JSON.stringify(manifest, null, 2)}\n`,
    'background.js': buildBackgroundJs(config),
    'sidepanel.html': buildSidepanelHtml(config),
    'sidepanel.css': buildSidepanelCss(),
    'sidepanel.js': buildSidepanelJs(config),
    'popup.html': buildPopupHtml(config),
    'popup.css': buildPopupCss(),
    'popup.js': buildPopupJs(config),
    'README.md': buildExtensionReadme(config),
  };

  if (config.enableFloatingLauncher) {
    files['content-google.js'] = buildContentGoogleJs();
    files['content-google.css'] = buildContentGoogleCss();
  }

  return { files, manifest };
}

/**
 * Generates a complete, Chrome-loadable Manifest V3 .zip archive in memory.
 */
export async function generateExtensionZipUint8Array(
  config: ChromeExtensionConfig
): Promise<Uint8Array> {
  const zip = new JSZip();
  const { files } = buildExtensionFilesMap(config);

  for (const [relativePath, content] of Object.entries(files)) {
    zip.file(relativePath, content);
  }

  for (const size of [16, 48, 128]) {
    zip.file(`icons/icon-${size}.png`, generateCodebodyIconPng(size));
  }

  return zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
