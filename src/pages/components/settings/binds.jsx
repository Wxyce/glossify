import { Kbd } from "@/components/ui/kbd";

export function KeyBinds() {
  return (
    <div className="flex flex-col p-2 px-4 gap-2 rounded-xl border border-border ">
      <h1>Keybinds</h1>
      <hr />
      <div className="flex flex-row gap-2">
        <h1>Next</h1>
        <Kbd>X</Kbd>
      </div>
      <div className="flex flex-row gap-2">
        <h1>Previous</h1>
        <Kbd>Z</Kbd>
      </div>
      <div className="flex flex-row gap-2">
        <h1>Voice</h1>
        <Kbd>C</Kbd>
      </div>
      <div className="flex flex-row gap-2">
        <h1>Reveal</h1>
        <Kbd>Space</Kbd>
      </div>
    </div>
  );
}
