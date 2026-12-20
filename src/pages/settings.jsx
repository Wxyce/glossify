import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import ModelSelect from "./components/settings/modelSelector";
import { Appearance } from "./components/settings/appearance";
import { AIsettings } from "./components/settings/ai";
import { KeyBinds } from "./components/settings/binds";

export function Settings() {
  const navigate = useNavigate();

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
    </div>
  );
}
