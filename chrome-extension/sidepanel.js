const DEFAULT_APP_URL = "https://ais-pre-mj3gqlxpy2qbse2ibp346d-212552110546.us-east5.run.app";
const DEFAULT_TAB = "home";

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
  const cleanBase = currentAppUrl.replace(/\/+$/, '');
  const params = new URLSearchParams({
    tab: currentTabKey,
    context: currentContext,
    source: 'chrome-extension',
  });
  if (currentPrompt) {
    params.set('prompt', currentPrompt.slice(0, 600));
  }
  frame.src = `${cleanBase}/extension-panel/?${params.toString()}`;
  updateActiveTabButton(currentTabKey);
}

async function initSidePanel() {
  const syncData = await chrome.storage.sync.get(['appUrl', 'defaultTab']);
  const localData = await chrome.storage.local.get([
    'pendingTab',
    'pendingContextUrl',
    'pendingPrompt',
  ]);

  currentAppUrl = (syncData.appUrl || DEFAULT_APP_URL).replace(/\/+$/, '');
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
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  currentAppUrl = normalized.replace(/\/+$/, '');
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
  chrome.tabs.create({ url: `${currentAppUrl}${path}` });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.pendingUpdatedAt) {
    initSidePanel();
  }
});

initSidePanel();
