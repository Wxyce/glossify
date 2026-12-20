import ModelSelect from "./modelSelector";
import { VoiceSelector } from "./voiceSelect";

export function AIsettings() {
  return (
    <div className="flex flex-col p-2 px-4 gap-2 rounded-xl border border-border ">
      <ModelSelect />
      <hr />
      <VoiceSelector />
    </div>
  );
}
