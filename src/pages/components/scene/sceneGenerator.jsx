import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { ArrowUpIcon, Zap, Menu, FilePlusCorner, Check } from "lucide-react";
import { useState } from "react";
import BorderBeam from "border-beam";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { parseClampedInteger } from "@/lib/amount";

import ModelSelect from "../editcards/modelSelector";

const MIN_SCENE_LINES = 2;
const MAX_SCENE_LINES = 20;
const DEFAULT_SCENE_LINES = 10;

export function SceneGenerator({
  onSubmit,
  onQuick,
  dialogLength,
  onDialogLength,
  generating,
}) {
  const [userPrompt, setUserPrompt] = useState("");
  const [dialogueAmount, setDialogueAmount] = useState(dialogLength);
  const canSend = userPrompt.trim().length > 0 && !generating;

  const normalizeDialogueAmount = (value) =>
    parseClampedInteger(value, MIN_SCENE_LINES, MAX_SCENE_LINES) ??
    parseClampedInteger(
      dialogLength,
      MIN_SCENE_LINES,
      MAX_SCENE_LINES,
    ) ??
    DEFAULT_SCENE_LINES;

  const commitDialogueAmount = () => {
    const nextAmount = normalizeDialogueAmount(dialogueAmount);
    setDialogueAmount(String(nextAmount));
    onDialogLength?.(nextAmount);
    return nextAmount;
  };

  const updateDialogueAmount = (e) => {
    const nextAmount = e.target.value;
    setDialogueAmount(nextAmount);

    const parsedAmount = parseClampedInteger(
      nextAmount,
      MIN_SCENE_LINES,
      MAX_SCENE_LINES,
    );
    if (parsedAmount != null) {
      onDialogLength?.(parsedAmount);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSend) return;

    commitDialogueAmount();
    onSubmit?.(userPrompt);
    setUserPrompt("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="fixed bottom-2 left-0 z-40 w-full p-4"
    >
      <BorderBeam className="w-full">
        <InputGroup className="w-full backdrop-blur-md has-[[data-slot=input-group-control]:focus-visible]:border-transparent has-[[data-slot=input-group-control]:focus-visible]:ring-0">
          <InputGroupTextarea
            className="w-full border-0 shadow-none focus-visible:ring-0 focus-visible:outline-none"
            value={userPrompt}
            onChange={(value) => setUserPrompt(value.target.value)}
            placeholder="Ask the agent to create cards."
          />
          <InputGroupAddon align="block-end">
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="outline" size="icon">
                    <Menu />
                  </Button>
                }
              />
              <DropdownMenuContent>
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={onQuick}>
                    <Zap />
                    Quick Generate
                  </DropdownMenuItem>
                  <Popover>
                    <PopoverTrigger
                      render={
                        <Button
                          variant="ghost"
                          className="h-auto w-full cursor-default justify-start gap-2.5 rounded-2xl px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground dark:hover:bg-accent aria-expanded:text-accent-foreground"
                        >
                          <FilePlusCorner />
                          Dialog Length
                        </Button>
                      }
                    />
                    <PopoverContent
                      onKeyDown={(e) => {
                        //keep the parent menu from hijacking typing/navigation keys
                        if (e.key !== "Escape") e.stopPropagation();
                      }}
                    >
                      <div className="flex flex-col gap-2">
                        <h1>Dialog Length</h1>
                        <div className="flex flex-row gap-2">
                          <Input
                            type="number"
                            value={dialogueAmount}
                            onChange={updateDialogueAmount}
                            onBlur={commitDialogueAmount}
                            min={MIN_SCENE_LINES}
                            max={MAX_SCENE_LINES}
                            step={1}
                            placeholder={String(DEFAULT_SCENE_LINES)}
                          ></Input>
                          <Button
                            size="icon-sm"
                            onClick={commitDialogueAmount}
                          >
                            <Check />
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <ModelSelect></ModelSelect>
            <InputGroupButton
              type="submit"
              variant="default"
              size="icon-sm"
              className="ml-auto"
              disabled={!canSend}
            >
              <ArrowUpIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </BorderBeam>
    </form>
  );
}
