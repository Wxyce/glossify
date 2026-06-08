const { app, BrowserWindow, ipcMain } = require("electron");
const ollama = require("ollama").default;

try {
  require('electron-reloader')(module);
} catch {
  
}

function createWindow() {
  const win = new BrowserWindow({
    width: 292,
    height: 430,
    resizable: true,
    maximizable: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    frame: true, 
    transparent: false,
    webPreferences: {
      contextIsolation: true,
      preload: require("path").join(__dirname, "preload.js")
    }
  });

  win.loadFile("index.html");
}

ipcMain.handle("ollama:chat", async (_event, payload) => {
  return ollama.chat(payload);
});

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
