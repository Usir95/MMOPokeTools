// PokeTools para escritorio: carga la app compilada (dist/) en una ventana propia.
const { app, BrowserWindow, protocol, net, shell, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');

// Esquema propio: rutas absolutas (/assets/...) y el historial de Vue funcionan igual que en la web,
// y el almacenamiento local queda fijo en app://poketools.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

const DIST = path.join(__dirname, '..', 'dist');

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const target = path.normalize(path.join(DIST, clean));
  // Nada fuera de dist/, y cualquier ruta de la app que no sea un archivo cae en index.html.
  if (!target.startsWith(DIST)) return path.join(DIST, 'index.html');
  try {
    if (fs.statSync(target).isFile()) return target;
  } catch { /* no existe */ }
  return path.join(DIST, 'index.html');
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 400,
    minHeight: 600,
    title: 'PokeTools',
    backgroundColor: '#0b1220',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true },
  });

  // Los enlaces externos se abren en el navegador, no dentro de la app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('app://')) {
      event.preventDefault();
      if (/^https?:/i.test(url)) void shell.openExternal(url);
    }
  });

  void win.loadURL('app://poketools/');
}

// Una sola ventana: si se abre otra vez, se enfoca la existente.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('app', (request) => {
      const { pathname } = new URL(request.url);
      return net.fetch(pathToFileURL(resolveFile(pathname)).toString());
    });
    createWindow();
  });

  app.on('window-all-closed', () => app.quit());
}
