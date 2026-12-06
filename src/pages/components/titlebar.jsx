import {
  Copy,
  CornerUpLeft,
  Filter,
  Minus,
  Search,
  Square,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import CreateDeckModal from "./decks/createDeckModal";

function TitleBarControls() {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    return window.api?.onMaximizedChanged?.((maximized) => {
      setIsMaximized(maximized);
    });
  }, []);

  return (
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
  );
}

function Navigation() {
  const navigate = useNavigate();

  return (
    <div className="flex items-center [-webkit-app-region:no-drag]">
      <Tabs>
        <TabsList>
          <TabsTrigger value="home" onClick={() => navigate("/")}>
            Home
          </TabsTrigger>
          <TabsTrigger value="stats" onClick={() => navigate("/stats")}>
            Stats
          </TabsTrigger>
          <TabsTrigger value="settings" onClick={() => navigate("/settings")}>
            Settings
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}

function FilterSearch() {
  return (
    <div className="flex items-center gap-2 [-webkit-app-region:no-drag]">
      <Button size="icon" variant="outline">
        <Search />
      </Button>
      <Button size="icon" variant="outline">
        <Filter />
      </Button>
    </div>
  );
}

function ExitButton({ text }) {
  const navigate = useNavigate();

  return (
    <Button
      className="[-webkit-app-region:no-drag]"
      size="lg"
      variant="ghost"
      onClick={() => navigate("/")}
    >
      <CornerUpLeft /> {text}
    </Button>
  );
}

export function TitleBar() {
  const [title, setTitle] = useState("Hello");
  const [type, setType] = useState("decks");

  useEffect(() => {
    window.api?.onTitleChanged?.((newTitle) => {
      setTitle(newTitle);
    });
    window.api?.onTitleTypeChanged?.((newType) => {
      setType(newType);
    });
  }, []);

  //types of titlebar: decks, cards, practice, stats, settings, flashcards, scene, wrapup
  if (type === "decks") {
    return (
      <header
        id="titlebar"
        className="fixed top-0 right-0 left-0 z-50 flex h-[var(--titlebar-height)] items-center gap-2 border-b border-border bg-secondary pl-[30px] pr-2 select-none [-webkit-app-region:drag]"
      >
        <Navigation />
        <CreateDeckModal />
        <FilterSearch />
        <TitleBarControls />
      </header>
    );
  } else if (type === "stats" || type === "settings") {
    return (
      <header
        id="titlebar"
        className="fixed top-0 right-0 left-0 z-50 flex h-[var(--titlebar-height)] items-center gap-2 border-b border-border bg-secondary pl-[30px] pr-2 select-none [-webkit-app-region:drag]"
      >
        <Navigation />
        <TitleBarControls />
      </header>
    );
  } else {
    return (
      <header
        id="titlebar"
        className="fixed top-0 right-0 left-0 z-50 flex h-[var(--titlebar-height)] items-center gap-2 border-b border-border bg-secondary pl-[30px] pr-2 select-none [-webkit-app-region:drag]"
      >
        <ExitButton text={title} />
        <TitleBarControls />
      </header>
    );
  }
}
