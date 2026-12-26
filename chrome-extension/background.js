// Codebody — Background Service Worker (Manifest V3)
const DEFAULT_APP_URL = "https://ais-pre-mj3gqlxpy2qbse2ibp346d-212552110546.us-east5.run.app";
const DEFAULT_TAB = "home";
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

  if (chrome.contextMenus) {
    chrome.contextMenus.removeAll(() => {
      chrome.contextMenus.create({
        id: CONTEXT_MENU_ID,
        title: 'Perguntar ao Assistente Gemini (Codebody)',
        contexts: ['selection'],
      });
    });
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
      const target = `${base}/extension-panel/?tab=${encodeURIComponent(tabKey || DEFAULT_TAB)}`;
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

  return false;
});
