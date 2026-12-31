const { app, BrowserWindow } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Desbloqueia o limite de 60 FPS (VSync) do navegador para rodar no máximo da GPU!
app.commandLine.appendSwitch('disable-frame-rate-limit');
app.commandLine.appendSwitch('disable-gpu-vsync');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

const ROOT_DIR = path.join(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const LAUNCHER_DIR = path.join(ROOT_DIR, 'launcher');
const SPLASH_PATH = path.join(LAUNCHER_DIR, 'splash.html');
const ICON_PATH = fs.existsSync(path.join(LAUNCHER_DIR, 'icone-jogo.ico'))
  ? path.join(LAUNCHER_DIR, 'icone-jogo.ico')
  : path.join(ROOT_DIR, 'public', 'favicon.ico');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.webmanifest': 'application/manifest+json',
};

function startLocalServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let filePath = path.join(DIST_DIR, urlPath === '/' ? 'index.html' : urlPath);

      // Prevent path traversal outside dist/
      if (!filePath.startsWith(DIST_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

let activeServer = null;

async function createWindow() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error('Pasta dist/ não encontrada. Rode "npm run build" primeiro.');
    app.quit();
    return;
  }

  let splash = null;
  const splashShownAt = Date.now();
  if (fs.existsSync(SPLASH_PATH)) {
    splash = new BrowserWindow({
      width: 380,
      height: 510,
      frame: false,
      transparent: true,
      resizable: false,
      center: true,
      alwaysOnTop: true,
      icon: ICON_PATH,
      backgroundColor: '#00000000',
    });
    splash.loadFile(SPLASH_PATH);
  }

  const started = await startLocalServer();
  activeServer = started.server;

  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    show: !splash,
    title: 'Nova York: Vida de Bob',
    icon: ICON_PATH,
    autoHideMenuBar: true,
    backgroundColor: '#090C12',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  const revealMain = () => {
    if (win.isDestroyed()) return;
    const elapsed = Date.now() - splashShownAt;
    const delay = splash ? Math.max(0, 1400 - elapsed) : 0;
    setTimeout(() => {
      if (splash && !splash.isDestroyed()) {
        splash.close();
        splash = null;
      }
      if (!win.isDestroyed()) {
        win.maximize();
        win.show();
        win.focus();
      }
    }, delay);
  };

  win.once('ready-to-show', revealMain);
  win.loadURL(`http://127.0.0.1:${started.port}/`);

  win.on('closed', () => {
    if (splash && !splash.isDestroyed()) {
      splash.close();
      splash = null;
    }
    if (activeServer) {
      activeServer.close();
      activeServer = null;
    }
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (activeServer) {
    activeServer.close();
    activeServer = null;
  }
  app.quit();
});
