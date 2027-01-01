import { CardsAddControls } from "./bottomForm";
import { Button } from "@/components/ui/button";
import { HoldDelete } from "@/components/ui/HoldDelete";
import { MessageCircle, MessageCircleOff, Settings } from "lucide-react";

export function CardsBottomControls({
  hasSelection,
  amountSelected,
  onAdd,
  onDelete,
  onCancel,
  chatVisibility,
  chatOpen = false,
}) {
  //different bottom bar on selection
  if (hasSelection) {
    return (
      <div className="bg-background-clear rounded-2xl border border-border backdrop-blur-md flex w-64 flex-col justify-center items-center gap-4 p-4">
        <p className="text-center text-sm text-muted-foreground">
          {amountSelected} {amountSelected === 1 ? "card" : "cards"} selected
        </p>
        <div className="flex w-full flex-row justify-center gap-4">
          <Button className="flex-1" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <div className="flex-1 [&>button]:w-full">
            <HoldDelete onDelete={onDelete} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-row justify-center gap-4">
      <Button
        className="backdrop-blur-md"
        variant="outline"
        size="icon"
        onClick={chatVisibility}
        aria-expanded={chatOpen}
      >
        {chatOpen ? <MessageCircleOff /> : <MessageCircle />}
      </Button>
      <CardsAddControls onAdd={onAdd}></CardsAddControls>
    </div>
  );
}
