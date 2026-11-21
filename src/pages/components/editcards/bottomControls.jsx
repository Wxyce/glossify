import { CardsAddControls } from "./bottomForm";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";

export function CardsBottomControls({ onAdd, chatVisibility }) {
  return (
    <div className="fixed bottom-2 w-full flex flex-row justify-center gap-4">
      <Button variant="outline" size="icon" onClick={chatVisibility}>
        <MessageCircle></MessageCircle>
      </Button>
      <CardsAddControls onAdd={onAdd}></CardsAddControls>
    </div>
  );
}
