const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  ollamaChat(payload) {
    return ipcRenderer.invoke("ollama", payload);
  },
  transcribe: (audioBuffer, lang) => ipcRenderer.invoke("transcribe", audioBuffer, lang),
  checkPronounciation: (audioBuffer, targetWord, lang) => ipcRenderer.invoke("checkPronounciation", audioBuffer, targetWord, lang),

  //#ollama
  //reading prompts
  readFlashcardPrompt: () => ipcRenderer.invoke('readFlashcardPrompt'),
  //getting model
  getModels: () => ipcRenderer.invoke('getModels'),
  //generating flash cards
  generateFlashCards: (flashcard) => ipcRenderer.invoke('generateFlashCards', flashcard),
  

  //settings
  getSelectedLanguage: () => ipcRenderer.invoke('getSelectedLanguage'),
  saveSelectedLanguage: (selectedLang) => ipcRenderer.invoke('saveSelectedLanguage', selectedLang),
  getSelectedModel: () => ipcRenderer.invoke('getSelectedModel'),
  saveSelectedModel: (selectedModel) => ipcRenderer.invoke('saveSelectedModel', selectedModel),

  //database
  getDecks: () => ipcRenderer.invoke('getDecks'),
  createDeck: (deck) => ipcRenderer.invoke('createDeck', deck),
  deleteDeck: (deck) => ipcRenderer.invoke('deleteDeck', deck),
  selectDeck: (id) => ipcRenderer.invoke('selectDeck', id),

  createCard: (card) => ipcRenderer.invoke('createCard', card),
  deleteCard: (id) => ipcRenderer.invoke('deleteCard', id),
  getCardsFromDeck: (deck_id) => ipcRenderer.invoke('getCardsFromDeck', deck_id),
  getCardsFromLang: (language) => ipcRenderer.invoke('getCardsFromLang', language),
});
