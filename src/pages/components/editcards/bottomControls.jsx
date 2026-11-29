import { CardsAddControls } from "./bottomForm";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";

export function CardsBottomControls({ hasSelection, onAdd, chatVisibility }) {
  //different bottom bar on selection
  if (hasSelection) {
    return <button>Hello</button>;
  }

  return (
    <div className="flex w-full flex-row justify-center gap-4">
      <Button
        className="backdrop-blur-md"
        variant="outline"
        size="icon"
        onClick={chatVisibility}
      >
        <MessageCircle></MessageCircle>
      </Button>
      <CardsAddControls onAdd={onAdd}></CardsAddControls>
    </div>
  );
}
