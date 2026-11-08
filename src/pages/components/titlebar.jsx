import { Copy, Filter, Minus, Search, Square, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Menubar,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
} from "@/components/ui/menubar";
import { Label } from "@/components/ui/label";

export function TitleBar() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("Hello");
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    window.api?.onTitleChanged?.((newTitle) => {
      setTitle(newTitle);
    });
  }, []);

  useEffect(() => {
    return window.api?.onMaximizedChanged?.((maximized) => {
      setIsMaximized(maximized);
    });
  }, []);

  return (
    <header
      id="titlebar"
      className="fixed top-0 right-0 left-0 z-50 flex h-[var(--titlebar-height)] items-center gap-2 border-b border-border pl-[30px] pr-2 select-none [-webkit-app-region:drag]"
    >
      <Label className="min-w-0 truncate text-sm font-medium text-foreground">
        {title}
      </Label>

      <div className="flex items-center [-webkit-app-region:no-drag]">
        <Menubar className="shadow-[inset_0_2px_2px_0_rgba(0,0,0,0.05)]">
          <MenubarMenu>
            <MenubarTrigger>
              <Button variant="ghost">Home</Button>
            </MenubarTrigger>
            <MenubarSeparator />
            <MenubarTrigger>
              <Button variant="ghost" onClick={() => navigate("/stats")}>
                Stats
              </Button>
            </MenubarTrigger>
            <MenubarSeparator />
            <MenubarTrigger>
              <Button variant="ghost" onClick={() => navigate("/settings")}>
                Settings
              </Button>
            </MenubarTrigger>
          </MenubarMenu>
        </Menubar>
        <Button size="icon-lg" variant="ghost" className="rounded-md">
          <Search className="h-4 w-4" />
        </Button>
        <Button size="icon-lg" variant="ghost" className="rounded-md">
          <Filter className="h-4 w-4" />
        </Button>
      </div>

      <div className="ml-auto flex items-center gap-0.5 [-webkit-app-region:no-drag]">
        <Button
          variant="ghost"
          size="icon-lg"
          className="rounded-md"
          aria-label="Minimize"
          onClick={() => window.api?.minimizeWindow?.()}
        >
          <Minus className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon-lg"
          className="rounded-md"
          aria-label={isMaximized ? "Restore" : "Maximize"}
          onClick={() => window.api?.toggleMaximizeWindow?.()}
        >
          {isMaximized ? (
            <Copy className="h-4 w-4" />
          ) : (
            <Square className="h-4 w-4" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon-lg"
          className="rounded-md hover:bg-destructive hover:text-white"
          aria-label="Close"
          onClick={() => window.api?.closeWindow?.()}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
