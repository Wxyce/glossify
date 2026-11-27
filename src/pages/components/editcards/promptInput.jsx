import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { ArrowUpIcon } from "lucide-react";
import { useState } from "react";

export function PromptInput({ onSubmit }) {
  const [text, setText] = useState("");
  const canSend = text.trim().length > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSend) return;

    onSubmit?.(text);
    setText("");
  };

  return (
    <>
      <form onSubmit={handleSubmit}>
        <InputGroup>
          <InputGroupTextarea
            value={text}
            onChange={(value) => setText(value.target.value)}
            placeholder="Ask the agent to create cards."
          />
          <InputGroupAddon align="block-end">
            <InputGroupButton>placeholder</InputGroupButton>
            <InputGroupButton
              type="submit"
              variant="default"
              size="icon-sm"
              disabled={!canSend}
            >
              <ArrowUpIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </>
  );
}
