import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { ArrowUpIcon } from "lucide-react";
import { useState } from "react";
import ModelSelect from "./modelSelector";

export function PromptInput({ onSubmit, generating }) {
  const [text, setText] = useState("");
  const canSend = text.trim().length > 0 && !generating;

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
      </form>
    </>
  );
}
