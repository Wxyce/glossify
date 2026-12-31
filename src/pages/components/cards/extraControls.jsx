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
import { useEffect } from "react";
import { stopActivePlayback } from "./readCard";

export function ExtraCardControls({ word, language }) {
  useEffect(() => {
    return () => stopActivePlayback();
  }, [word, language]);

  async function searchPronunciation() {
    await window.api.searchPronunciation(word);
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
