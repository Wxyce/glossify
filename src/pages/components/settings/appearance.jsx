import { InterfaceSize } from "./uiSize";
import { Theme } from "./theme";

export function Appearance() {
  return (
    <div className="flex flex-col p-2 px-4 gap-2 rounded-xl border border-border ">
      <h1>Appearance</h1>
      <hr />
      <Theme />
      <InterfaceSize />
    </div>
  );
}
