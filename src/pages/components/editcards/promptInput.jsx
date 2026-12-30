import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { ArrowUpIcon, Zap, Menu, FilePlusCorner, Check } from "lucide-react";
import { useState } from "react";
import ModelSelect from "./modelSelector";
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

export function PromptInput({
  onSubmit,
  onQuick,
  generating,
  disabled = false,
  cardAmount,
  onAmount,
}) {
  const [text, setText] = useState("");
  const [amount, setAmount] = useState(cardAmount);

  const blocked = generating || disabled;
  const canSend = text.trim().length > 0 && !blocked;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSend) return;

    onSubmit?.(text);
    setText("");
  };

  const changeAmount = (e) => {
    setAmount(e.target.value);
  };

  return (
    <>
      <form onSubmit={handleSubmit}>
        <BorderBeam>
          <InputGroup className="has-[[data-slot=input-group-control]:focus-visible]:border-transparent has-[[data-slot=input-group-control]:focus-visible]:ring-0">
            <InputGroupTextarea
              className="border-0 shadow-none focus-visible:ring-0 focus-visible:outline-none"
              value={text}
              onChange={(value) => setText(value.target.value)}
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
                    <DropdownMenuItem
                      disabled={blocked}
                      onClick={() => {
                        if (blocked) return;
                        onQuick?.();
                      }}
                    >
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
                            Card Amount
                          </Button>
                        }
                      />
                      <PopoverContent>
                        <div className="flex flex-col gap-2">
                          <h1>Card Amount</h1>
                          <div className="flex flex-row gap-2">
                            <Input
                              type="number"
                              value={amount}
                              onChange={changeAmount}
                              min={0}
                              max={20}
                              step={1}
                              placeholder="0"
                            ></Input>
                            <Button
                              size="icon-sm"
                              onClick={() => {
                                onAmount(amount);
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
    </>
  );
}
