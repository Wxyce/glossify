import { SceneText } from "./scenetext";

export function SceneUI({ dialogue }) {
  if (!Array.isArray(dialogue)) return null;

  return (
    <div>
      {dialogue.map((item, index) => (
        <SceneText key={index} dialogueLine={item} />
      ))}
    </div>
  );
}
