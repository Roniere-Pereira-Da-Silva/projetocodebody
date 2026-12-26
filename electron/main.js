const { app, BrowserWindow, screen, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const isDev = require('electron-is-dev');
const Database = require('better-sqlite3');

let mainWindow;
let db;

// Inicializa Banco de Dados Local (SQLite)
function initDatabase() {
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'codebody_local.db');
    const logPath = path.join(userDataPath, 'app.log');

    // Logs básicos para debug local
    function log(message) {
        const timestamp = new Date().toISOString();
        fs.appendFileSync(logPath, `[${timestamp}] ${message}\n`);
    }

    try {
        db = new Database(dbPath);
        log(`Banco de dados iniciado em: ${dbPath}`);

        // Criar tabela de Key-Value para persistência flexível (compatível com a lógica atual)
        db.exec(`
            CREATE TABLE IF NOT EXISTS storage (
                key TEXT PRIMARY KEY,
                value TEXT
            )
        `);
        log('Estrutura de tabelas verificada.');
    } catch (err) {
        log(`Erro ao inicializar DB: ${err.message}`);
    }
}

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: Math.min(1440, width * 0.9),
    height: Math.min(900, height * 0.9),
    minWidth: 1024,
    minHeight: 768,
    show: false,
    icon: path.join(__dirname, '../public/code-body.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'default',
    autoHideMenuBar: true,
  });

  const url = isDev 
    ? 'http://localhost:9002' 
    : `file://${path.join(__dirname, '../out/index.html')}`;

  mainWindow.loadURL(url);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }
}

// IPC Handlers para Banco de Dados
ipcMain.handle('db:get', (event, key) => {
    try {
        const row = db.prepare('SELECT value FROM storage WHERE key = ?').get(key);
        return row ? JSON.parse(row.value) : null;
    } catch (err) {
        console.error('DB Get Error:', err);
        return null;
    }
});

ipcMain.handle('db:set', (event, key, value) => {
    try {
        const statement = db.prepare('INSERT OR REPLACE INTO storage (key, value) VALUES (?, ?)');
        statement.run(key, JSON.stringify(value));
        return true;
    } catch (err) {
        console.error('DB Set Error:', err);
        return false;
    }
});

// IPC Handlers para Backup e Restauração
ipcMain.handle('app:backup', async () => {
    const { filePath } = await dialog.showSaveDialog(mainWindow, {
        title: 'Exportar Backup de Dados',
        defaultPath: path.join(app.getPath('documents'), `codebody_backup_${new Date().toISOString().split('T')[0]}.db`),
        filters: [{ name: 'SQLite Database', extensions: ['db'] }]
    });

    if (filePath) {
        try {
            db.backup(filePath);
            return { success: true, path: filePath };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }
    return { success: false, cancelled: true };
});

ipcMain.handle('app:restore', async () => {
    const { filePaths } = await dialog.showOpenDialog(mainWindow, {
        title: 'Selecionar Backup para Restaurar',
        filters: [{ name: 'SQLite Database', extensions: ['db'] }],
        properties: ['openFile']
    });

    if (filePaths && filePaths.length > 0) {
        const sourcePath = filePaths[0];
        const dbPath = path.join(app.getPath('userData'), 'codebody_local.db');

        const { response } = await dialog.showMessageBox(mainWindow, {
            type: 'warning',
            buttons: ['Cancelar', 'Confirmar Restauração'],
            title: 'Atenção: Substituir Dados',
            message: 'A restauração irá apagar todos os dados atuais e substituí-los pelo backup selecionado. Deseja continuar?',
            defaultId: 0
        });

        if (response === 1) {
            try {
                db.close();
                fs.copyFileSync(sourcePath, dbPath);
                db = new Database(dbPath);
                return { success: true };
            } catch (err) {
                return { success: false, error: err.message };
            }
        }
    }
    return { success: false, cancelled: true };
});

ipcMain.handle('app:info', () => {
    return {
        version: app.getVersion(),
        isDev: isDev,
        platform: process.platform,
        userData: app.getPath('userData')
    };
});

app.whenReady().then(() => {
  initDatabase();
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});