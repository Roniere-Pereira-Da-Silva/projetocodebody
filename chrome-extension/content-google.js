// Codebody — Botão rápido integrado ao Google Drive, Classroom, Docs, Planilhas e Meet
(function injectCodebodyLauncher() {
  if (document.getElementById('codebody-google-launcher')) return;

  const btn = document.createElement('button');
  btn.id = 'codebody-google-launcher';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Abrir painel lateral do Codebody');
  btn.innerHTML =
    '<span class="cb-launcher-dot"></span><span class="cb-launcher-text">Codebody</span>';

  btn.addEventListener('click', () => {
    chrome.runtime.sendMessage({
      type: 'CODEBODY_OPEN_SIDEPANEL',
      tabKey: 'home',
    });
  });

  document.body.appendChild(btn);
})();
