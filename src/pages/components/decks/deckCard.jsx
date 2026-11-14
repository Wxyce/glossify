import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import DeckPracticeModal from "./deckControls/deckPracticeModal";
import DeckControlsModal from "./deckControls/deckControlsModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditButton } from "./deckControls/editButton";

export function DeckCardOverlay({ deck }) {
  const style = {
    padding: "16px",
    cursor: "grabbing",
    height: "100px",
  };

  return (
    <div style={style} className="bg-secondary rounded-lg border border-border">
      <h3>{deck?.name}</h3>
      <p>{deck?.language}</p>
    </div>
  );
}

export default function DeckCard({ id, deck, onUpdate }) {
  const [editOpen, setEditOpen] = useState(false);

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
      className="bg-secondary rounded-lg border border-border"
    >
      <div className="flex-col">
        <Dialog>
          <DialogTrigger className="no-underline hover:underline">
            {deck?.name}
          </DialogTrigger>
          <DialogContent>
            <DeckPracticeModal deckId={id} deckName={deck?.name} />
          </DialogContent>
        </Dialog>
        <h1 className="text-black">{deck?.language}</h1>
        <DropdownMenu>
          <DropdownMenuTrigger
            className={buttonVariants({ variant: "outline" })}
            onPointerDown={(event) => event.stopPropagation()}
          >
            Open
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuGroup>
              <EditButton onEdit={() => setEditOpen(true)} />
              <DropdownMenuItem>Cards</DropdownMenuItem>
              <DropdownMenuItem>Delete</DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Drawer
          open={editOpen}
          onOpenChange={setEditOpen}
          swipeDirection="right"
        >
          <DrawerContent>
            <DeckControlsModal
              deckId={id}
              deckName={deck?.name}
              onUpdate={onUpdate}
            />
          </DrawerContent>
        </Drawer>
      </div>
    </motion.div>
  );
}
