const path = require("node:path");

let storagePromise;

async function getStorage() {
  if (!storagePromise) {
    storagePromise = import("electron-store").then(({ default: Store }) => {
      const isDev = process.env.NODE_ENV !== "production";

      return new Store({
        name: "settings",
        projectName: "languagelearning",
        ...(isDev ? { cwd: path.join(process.cwd(), ".store") } : {}),
      });
    });
  }

  return storagePromise;
}

async function getSelectedLanguage() {
  const defaultLang = { code: "en", name: "English" };
  const storage = await getStorage();
  const selectedLang = storage.get("selected-language");

  if (selectedLang) {
    return selectedLang;
  }

  storage.set("selected-language", defaultLang);
  return defaultLang;
}

async function saveSelectedLanguage(selectedLang) {
  const storage = await getStorage();
  storage.set("selected-language", selectedLang);
  console.log("selected lang saved: ", selectedLang);
  return selectedLang;
}

module.exports = {
  getSelectedLanguage,
  saveSelectedLanguage,
};
