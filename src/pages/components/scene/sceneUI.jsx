import { Spinner } from "@/components/ui/spinner";
import { SceneText } from "./scenetext";

export function SceneUI({ dialogue, isGenerating }) {
  if (!Array.isArray(dialogue))
    return (
      <div className="flex flex-row gap-2 items-center justify-center h-full w-full p-4">
        <h1 className="shimmer">Generation failed try again.</h1>
      </div>
    );

  return isGenerating ? (
    <div className="flex flex-row gap-2 items-center justify-center h-full w-full p-4">
      <Spinner />
      <h1 className="shimmer">Generating...</h1>
    </div>
  ) : (
    <div className="relative z-0 h-full overflow-y-auto p-4 pb-60 [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent]">
      {dialogue.map((item, index) => (
        <SceneText key={index} dialogueLine={item} />
      ))}
    </div>
  );
}
