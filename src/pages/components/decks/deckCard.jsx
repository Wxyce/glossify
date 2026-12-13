import { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { Button, buttonVariants } from "@/components/ui/button";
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
import DeckDeleteModal from "./deckControls/deckDeleteModal";
import { useNavigate } from "react-router-dom";
import { EllipsisVertical } from "lucide-react";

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
  const navigate = useNavigate();

  const [practiceOpen, setPracticeOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const {
    setNodeRef,
    attributes,
    listeners,
    isDragging,
    transform,
    transition,
  } = useSortable({
    id,
    //dont let the card be dragged while any of its modals is open
    disabled: practiceOpen || editOpen || deleteOpen,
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
      className="bg-secondary rounded-xl border border-border"
    >
      <div className="flex-col">
        <Dialog open={practiceOpen} onOpenChange={setPracticeOpen}>
          <DialogTrigger
            className="no-underline hover:underline"
            onPointerDown={(event) => event.stopPropagation()}
          >
            {deck?.name}
          </DialogTrigger>
          <DialogContent>
            <DeckPracticeModal deckId={id} deckName={deck?.name} />
          </DialogContent>
        </Dialog>
        <h1>{deck?.language}</h1>
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              onPointerDown={(event) => event.stopPropagation()}
              render={
                <Button variant="outline" size="icon">
                  <EllipsisVertical></EllipsisVertical>
                </Button>
              }
            ></DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuGroup>
                <EditButton onEdit={() => setEditOpen(true)} />
                <DropdownMenuItem onClick={() => navigate(`/cards/${id}`)}>
                  Cards
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDeleteOpen(true)}>
                  Delete
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <DeckControlsModal
          open={editOpen}
          onOpenChange={setEditOpen}
          deckId={id}
          deckName={deck?.name}
          onUpdate={onUpdate}
        />
        <DeckDeleteModal
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          deckId={id}
          deckName={deck?.name}
          onUpdate={onUpdate}
        ></DeckDeleteModal>
      </div>
    </motion.div>
  );
}
