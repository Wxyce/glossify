import { useEffect, useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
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
import { useDndMonitor } from "@dnd-kit/core";
import { Badge } from "@/components/ui/badge";

import { LANGUAGES } from "@/constants/languages";

function getLanguageName(langCode) {
  return LANGUAGES.find((lang) => lang.code === langCode)?.name;
}

export function DeckCardOverlay({ deck }) {
  const dragVelocity = useMotionValue(0);
  const lastMove = useRef({ x: 0, time: 0 });
  const stopTimer = useRef(null);

  //drop the tilt back to zero when the card is not being moved
  const stopTilt = () => {
    if (stopTimer.current) {
      clearTimeout(stopTimer.current);
      stopTimer.current = null;
    }
    dragVelocity.set(0);
  };

  useDndMonitor({
    onDragMove(event) {
      const now = performance.now();
      const previous = lastMove.current;

      //only measure once we have a previous point to compare against
      if (previous.time > 0) {
        const elapsed = Math.max(now - previous.time, 1);
        const pixelsPerSecond = ((event.delta.x - previous.x) / elapsed) * 1000;
        dragVelocity.set(pixelsPerSecond);
      }

      lastMove.current = { x: event.delta.x, time: now };

      //no movement for a moment means the card should swing back upright
      if (stopTimer.current) clearTimeout(stopTimer.current);
      stopTimer.current = setTimeout(() => {
        stopTimer.current = null;
        dragVelocity.set(0);
      }, 80);
    },
    onDragEnd: stopTilt,
    onDragCancel: stopTilt,
  });

  useEffect(() => stopTilt, []);

  //tilt reacts to how fast the card is being dragged, then springs back upright
  const rawRotate = useTransform(dragVelocity, [-1500, 0, 1500], [-15, 0, 15], {
    clamp: true,
  });
  const rotate = useSpring(rawRotate, { stiffness: 300, damping: 20 });

  return (
    <motion.div
      style={{ rotate }}
      initial={{ scale: 1 }}
      animate={{ scale: 1.1 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="bg-secondary-foreground rounded-lg border border-border p-4 h-[100px] cursor-grabbing  active:cursor-grabbing select-none"
    >
      <h3>{deck?.name}</h3>
      <p className="text-secondary-foreground text-sm">
        {getLanguageName(deck?.language)}
      </p>
    </motion.div>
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
          <div className="flex flex-row justify-between items-center w-full gap-2">
            <DialogTrigger
              className="no-underline hover:underline truncate min-w-0"
              onPointerDown={(event) => event.stopPropagation()}
              aria-label={`${deck?.name}`}
              title={`${deck?.name}`}
            >
              {deck?.name}
            </DialogTrigger>
            <Badge variant="secondary" className="shrink-0">
              {deck?.due_count} due
            </Badge>
          </div>
          <DialogContent>
            <DeckPracticeModal
              deckId={id}
              deckName={deck?.name}
              dueAmount={deck?.due_count}
              selectedLanguage={getLanguageName(deck?.language)}
            />
          </DialogContent>
        </Dialog>
        <p className="text-secondary-foreground text-sm">
          {getLanguageName(deck?.language)}
        </p>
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
          selectedLanguage={getLanguageName(deck?.language)}
        ></DeckDeleteModal>
      </div>
    </motion.div>
  );
}
