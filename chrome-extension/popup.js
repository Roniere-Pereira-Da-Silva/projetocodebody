const DEFAULT_APP_URL = "https://ais-pre-mj3gqlxpy2qbse2ibp346d-212552110546.us-east5.run.app";

const statusEl = document.getElementById('surface-status');
const urlInput = document.getElementById('popup-url');
let currentAppUrl = DEFAULT_APP_URL;

async function initPopup() {
  const stored = await chrome.storage.sync.get(['appUrl']);
  currentAppUrl = (stored.appUrl || DEFAULT_APP_URL).replace(/\/+$/, '');
  urlInput.value = currentAppUrl;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url || '';
  if (url.includes('classroom.google.com')) statusEl.textContent = 'Google Sala de Aula detectado';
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
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  currentAppUrl = normalized.replace(/\/+$/, '');
  await chrome.storage.sync.set({ appUrl: currentAppUrl });
  statusEl.textContent = 'Endereço salvo com sucesso!';
});

initPopup();
