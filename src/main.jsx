import React from "react";
import { HashRouter } from "react-router-dom";
import ReactDOM from "react-dom/client";
import App from "./App";
import { applyTheme } from "./lib/theme";

async function start() {
  let theme = "system";
  let onboardingActive = true;

  try {
    theme = (await window.api?.getTheme?.()) || "system";
  } catch (error) {
    console.error("failed to load theme", error);
  }

  try {
    const savedOnboardingActive = await window.api?.getOnboardingActive?.();
    if (typeof savedOnboardingActive === "boolean") {
      onboardingActive = savedOnboardingActive;
    }
  } catch (error) {
    console.error("failed to load onboarding state", error);
  }

  applyTheme(theme);

  const root = ReactDOM.createRoot(document.getElementById("root"));
  root.render(
    <React.StrictMode>
      <HashRouter>
        <App onboardingActive={onboardingActive} />
      </HashRouter>
    </React.StrictMode>,
  );
}

start();
