import { useEffect } from "react";

import { Appearance } from "./components/settings/appearance";
import { AIsettings } from "./components/settings/ai";
import { KeyBinds } from "./components/settings/binds";
import { ReplayOnboarding } from "./components/settings/replayOnboarding";

export function Settings() {
  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitleType("settings");
    }
  }, []);

  return (
    <div className="flex flex-col gap-2 p-4">
      <Appearance />
      <AIsettings />
      <KeyBinds />
      <ReplayOnboarding />
    </div>
  );
}
