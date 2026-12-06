import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { ReadButton } from "./readCard";

export function ExtraCardControls({ word, language }) {
  async function searchPronunciation() {
    await window.api.openweb(`https://forvo.com/search/${word}/${language}`);
  }

  return (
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
          <ReadButton text={word} language={language} />
          <DropdownMenuItem onClick={searchPronunciation}>
            Search Pronunciation
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
