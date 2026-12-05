const { app, BrowserWindow, net, shell } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PREFERRED_PORT = 41739;
const DIST_DIR = path.join(__dirname, '..', 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const enkaCache = new Map();

async function handleEnkaProxy(uid, res) {
  const now = Date.now();
  const cached = enkaCache.get(uid);
  if (cached && cached.expiresAt > now) {
    res.writeHead(cached.status, {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Enka-Cache': 'HIT',
    });
    res.end(cached.body);
    return;
  }

  try {
    // Use Electron's net.fetch so Windows system proxy settings are automatically respected
    const upstream = await net.fetch(`https://enka.network/api/uid/${uid}/`, {
      headers: {
        'User-Agent': 'GenshinArtifactAnalyzeDesktop/1.0',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(15000),
    });

    const body = await upstream.text();
    let ttlSeconds = 60;
    if (upstream.ok) {
      try {
        const parsed = JSON.parse(body);
        if (typeof parsed.ttl === 'number' && parsed.ttl > 10) {
          ttlSeconds = Math.min(parsed.ttl, 300);
        }
      } catch {
        // Keep default TTL
      }
      enkaCache.set(uid, {
        expiresAt: now + ttlSeconds * 1000,
        status: upstream.status,
        body,
      });
    }

    res.writeHead(upstream.status, {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Enka-Cache': 'MISS',
    });
    res.end(body);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown network error';
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        error: `无法连接到 Enka.Network（${message}）。请检查网络连接或改用 GOOD JSON 导入。`,
      }),
    );
  }
}

function serveStaticFile(urlPathname, res) {
  let cleanPath = decodeURIComponent(urlPathname.split('?')[0]);
  if (cleanPath === '/' || cleanPath === '') {
    cleanPath = '/index.html';
  }

  const resolved = path.resolve(DIST_DIR, '.' + cleanPath);
  if (!resolved.startsWith(DIST_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  let filePath = resolved;
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback to index.html
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
}

function startLocalServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      const reqUrl = req.url || '/';

      const enkaMatch = /^\/api\/enka\/(\d{9,10})\/?(\?.*)?$/.exec(reqUrl);
      if (enkaMatch) {
        await handleEnkaProxy(enkaMatch[1], res);
        return;
      }
      if (reqUrl.startsWith('/api/enka/')) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'UID 格式无效，请输入 9~10 位数字 UID。' }));
        return;
      }

      serveStaticFile(reqUrl, res);
    });

    server.on('error', (err) => {
      if (err && err.code === 'EADDRINUSE') {
        // Fallback to any available ephemeral port if preferred port is busy
        server.listen(0, '127.0.0.1', () => {
          const addr = server.address();
          resolve({ server, port: addr.port });
        });
      } else {
        reject(err);
      }
    });

    server.listen(PREFERRED_PORT, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

let mainWindow = null;
let localServer = null;

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    const started = await startLocalServer();
    localServer = started.server;

    mainWindow = new BrowserWindow({
      width: 1380,
      height: 900,
      minWidth: 960,
      minHeight: 680,
      title: '提瓦特配装寻优器 · Genshin Artifact Analyze',
      backgroundColor: '#f3f1eb',
      autoHideMenuBar: true,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('http://') || url.startsWith('https://')) {
        shell.openExternal(url);
      }
      return { action: 'deny' };
    });

    await mainWindow.loadURL(`http://127.0.0.1:${started.port}/`);

    mainWindow.on('closed', () => {
      mainWindow = null;
    });
  });

  app.on('window-all-closed', () => {
    if (localServer) {
      localServer.close();
      localServer = null;
    }
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
