import { SceneText } from "./scenetext";

export function SceneUI({ dialogue }) {
  if (!Array.isArray(dialogue)) return null;

  return (
    <div className="relative z-0 h-full overflow-y-auto p-4 pb-60 [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent]">
      {dialogue.map((item, index) => (
        <SceneText key={index} dialogueLine={item} />
      ))}
    </div>
  );
}
