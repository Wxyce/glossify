const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  ollamaChat(payload) {
    return ipcRenderer.invoke("ollama", payload);
  },
  transcribe: (audioBuffer, lang) => ipcRenderer.invoke("transcribe", audioBuffer, lang),

  //reading prompts
  readFlashcardPrompt: () => ipcRenderer.invoke('readFlashcardPrompt'),

  //settings
  getSelectedLanguage: () => ipcRenderer.invoke('getSelectedLanguage'),
  saveSelectedLanguage: (selectedLang) => ipcRenderer.invoke('saveSelectedLanguage', selectedLang)
});
