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

import ModelSelect from "../editcards/modelSelector";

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

  const updateDialogueAmount = (e) => {
    setDialogueAmount(e.target.value);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSend) return;

    onSubmit?.(userPrompt);
    setUserPrompt("");
  };

  return (
    <form
      onSubmit={handleSubmit}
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
                    <PopoverContent>
                      <div className="flex flex-col gap-2">
                        <h1>Dialog Length</h1>
                        <div className="flex flex-row gap-2">
                          <Input
                            type="number"
                            value={dialogueAmount}
                            onChange={updateDialogueAmount}
                            min={0}
                            max={20}
                            step={1}
                            placeholder="0"
                          ></Input>
                          <Button
                            size="icon-sm"
                            onClick={() => {
                              onDialogLength(dialogueAmount);
                            }}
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
