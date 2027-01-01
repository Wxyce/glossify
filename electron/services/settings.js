const { app } = require("electron");

let storagePromise;

async function getStorage() {
  if (!storagePromise) {
    storagePromise = import("electron-store").then(({ default: Store }) => {
      const storageRoot = app.getPath("userData");

      return new Store({
        name: "settings",
        projectName: "languagelearning",
        cwd: storageRoot,
      });
    });
  }

  return storagePromise;
}

// model selection

async function getSelectedModel() {
  try {
    const storage = await getStorage();
    const selectedModel = storage.get("selected-model");

    return typeof selectedModel === "string" && selectedModel.trim()
      ? selectedModel
      : null;
  } catch (error) {
    console.log("getting selected model error:", error);
    return null;
  }
}

async function saveSelectedModel(selectedModel) {
  if (typeof selectedModel !== "string" || !selectedModel.trim()) {
    throw new Error("Invalid model selection.");
  }

  const storage = await getStorage();
  const trimmedModel = selectedModel.trim();
  storage.set("selected-model", trimmedModel);
  console.log("selected model saved: ", trimmedModel);
  return trimmedModel;
}

//theme selection

async function getTheme() {
  try {
    const storage = await getStorage();
    const theme = storage.get("theme");

    if (!theme) {
      return "system";
    }

    return theme;
  } catch (error) {
    console.log("error getting selected theme", error);
    return "system";
  }
}

async function saveTheme(theme) {
  const storage = await getStorage();
  storage.set("theme", theme);
  console.log("theme saved:", theme);
  return theme;
}

const INTERFACE_SIZES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const MIN_INTERFACE_SIZE = INTERFACE_SIZES[0];
const MAX_INTERFACE_SIZE = INTERFACE_SIZES[INTERFACE_SIZES.length - 1];

function normalizeInterfaceSize(value) {
  const parsed = typeof value === "number" ? value : Number(value);

  if (value == null || value === "" || !Number.isFinite(parsed)) {
    return 1;
  }

  const clamped = Math.min(
    Math.max(parsed, MIN_INTERFACE_SIZE),
    MAX_INTERFACE_SIZE,
  );

  //snap to closest interface scale
  return INTERFACE_SIZES.reduce((closest, option) =>
    Math.abs(option - clamped) < Math.abs(closest - clamped) ? option : closest,
  );
}

function validateInterfaceSize(value) {
  if (!INTERFACE_SIZES.includes(value)) {
    throw new Error(
      "Interface size must be in [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]",
    );
  }

  return value;
}

async function getInterfaceSize() {
  try {
    const storage = await getStorage();
    const interfaceSize = normalizeInterfaceSize(storage.get("interface-size"));

    if (!interfaceSize) {
      return 1;
    }

    return interfaceSize;
  } catch (error) {
    console.log("error getting interface size", error);
    return 1;
  }
}

async function saveInterfaceSize(newSize) {
  const validSize = validateInterfaceSize(newSize);
  const storage = await getStorage();

  storage.set("interface-size", validSize);
  console.log("interface size changed", validSize);

  return validSize;
}

async function getOnboardingActive() {
  try {
    const storage = await getStorage();
    const onboardingActive = storage.get("onboarding-active");

    //only a saved boolean counts; a falsy `false` is a completed onboarding
    if (typeof onboardingActive !== "boolean") return true;

    return onboardingActive;
  } catch (error) {
    console.log("error getting onboarding active", error);
    return true;
  }
}

async function saveOnboardingActive(activity) {
  const storage = await getStorage();

  if (typeof activity !== "boolean") {
    throw new Error("activity was not a true or false");
  }

  storage.set("onboarding-active", activity);
  console.log("on boarding active changed", activity);

  return activity;
}

module.exports = {
  getSelectedModel,
  saveSelectedModel,
  getTheme,
  saveTheme,
  getInterfaceSize,
  saveInterfaceSize,
  normalizeInterfaceSize,
  validateInterfaceSize,
  getOnboardingActive,
  saveOnboardingActive,
};
