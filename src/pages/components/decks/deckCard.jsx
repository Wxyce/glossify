import DeckControlsModal from "./deckControlsModal";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import DeckPracticeModal from "./deckPracticeModal";
import { Ellipsis } from "lucide-react";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/ui/drawer";

export function DeckCardOverlay({ deck }) {
  const style = {
    padding: "16px",
    cursor: "grabbing",
    height: "100px",
  };

  return (
    <div style={style} className="bg-secondary">
      <h3>{deck?.name}</h3>
      <p>{deck?.language}</p>
    </div>
  );
}

export default function DeckCard({ id, deck, onUpdate }) {
  const {
    setNodeRef,
    attributes,
    listeners,
    isDragging,
    transform,
    transition,
  } = useSortable({
    id,
  });

  const style = {
    padding: "16px",
    cursor: "grab",
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <motion.div
      layout={!isDragging}
      animate={{ opacity: isDragging ? 0.3 : 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={style}
      className="bg-secondary"
    >
      <div className="flex-col">
        <Dialog>
          <DialogTrigger>{deck?.name}</DialogTrigger>
          <DialogContent>
            <DeckPracticeModal deckId={id} deckName={deck?.name} />
          </DialogContent>
        </Dialog>
        <h1>{deck?.language}</h1>
        <Drawer swipeDirection="right">
          <DrawerTrigger
            onPointerDown={(event) => event.stopPropagation()}
            render={
              <Button variant="outline" size="icon-lg" className="rounded-md">
                <Ellipsis className="h-4 w-4" />
              </Button>
            }
          />
          <DrawerContent>
            <DeckControlsModal deckId={id} deckName={deck?.name} />
          </DrawerContent>
        </Drawer>
      </div>
    </motion.div>
  );
}
