import {
  Copy,
  CornerUpLeft,
  Download,
  Filter,
  Minus,
  Square,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import CreateDeckModal from "./decks/createDeckModal";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverDescription,
} from "@/components/ui/popover";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { LANGUAGES } from "@/constants/languages";
import { useDeckFilter } from "./decks/deckfilterContext";
import { useDeckTransfer } from "./editcards/deckTransferContext";

function TitleBarControls({ showExportImport = false }) {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    return window.api?.onMaximizedChanged?.((maximized) => {
      setIsMaximized(maximized);
    });
  }, []);

  return (
    <div className="ml-auto flex items-center gap-2 [-webkit-app-region:no-drag]">
      {showExportImport && <ExportImport />}
      <div className="flex items-center gap-0.5">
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
  const { searchText, setSearchText, languages, setLanguages } =
    useDeckFilter();

  return (
    <div className="flex items-center gap-2 [-webkit-app-region:no-drag] ">
      <Field orientation="horizontal">
        <Input
          type="search"
          placeholder="Search..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
      </Field>
      <Popover>
        <PopoverTrigger
          render={
            <Button size="icon" variant="outline">
              <Filter />
            </Button>
          }
        />
        <PopoverContent className="flex w-50 flex-col">
          <PopoverHeader>
            <PopoverTitle>Filter</PopoverTitle>
            <PopoverDescription>Filter by language</PopoverDescription>
            <ToggleGroup
              multiple
              orientation="vertical"
              value={languages}
              onValueChange={setLanguages}
              className="w-full"
            >
              {LANGUAGES.map((lang) => (
                <ToggleGroupItem
                  value={lang.code}
                  key={lang.code}
                  className="justify-start"
                >
                  {lang.name}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </PopoverHeader>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function ExportImport() {
  const { exportActiveDeck, importActiveDeck, activeId, busy } =
    useDeckTransfer();

  return (
    <div className="flex flex-row gap-2 [-webkit-app-region:no-drag]">
      <Button
        size="icon"
        variant="outline"
        title="export"
        disabled={!activeId || busy}
        onClick={exportActiveDeck}
      >
        <Download />
      </Button>
      <Button
        size="icon"
        variant="outline"
        title="import"
        disabled={!activeId || busy}
        onClick={importActiveDeck}
      >
        <Upload />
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
    const offTitle = window.api?.onTitleChanged?.((newTitle) =>
      setTitle(newTitle),
    );
    const offType = window.api?.onTitleTypeChanged?.((newType) =>
      setType(newType),
    );
    return () => {
      offTitle?.();
      offType?.();
    };
  }, []);

  //types of titlebar: decks, cards, practice, stats, settings, flashcards, scene, wrapup
  if (type === "decks") {
    return (
      <header
        id="titlebar"
        className="fixed top-0 right-0 left-0 z-50 flex h-[var(--titlebar-height)] items-center gap-2 border-b border-border bg-secondary pl-2 pr-2 select-none [-webkit-app-region:drag]"
      >
        <Navigation />
        <FilterSearch />
        <CreateDeckModal />
        <TitleBarControls />
      </header>
    );
  } else if (type === "stats" || type === "settings") {
    return (
      <header
        id="titlebar"
        className="fixed top-0 right-0 left-0 z-50 flex h-[var(--titlebar-height)] items-center gap-2 border-b border-border bg-secondary pl-2 pr-2 select-none [-webkit-app-region:drag]"
      >
        <Navigation />
        <TitleBarControls />
      </header>
    );
  } else if (type === "onboarding") {
    return (
      <header
        id="titlebar"
        className="fixed top-0 right-0 left-0 z-50 flex h-[var(--titlebar-height)] items-center gap-2 border-b border-border bg-secondary pl-2 pr-2 select-none [-webkit-app-region:drag]"
      >
        <TitleBarControls />
      </header>
    );
  } else if (type === "cards") {
    return (
      <header
        id="titlebar"
        className="fixed top-0 right-0 left-0 z-50 flex h-[var(--titlebar-height)] items-center gap-2 border-b border-border bg-secondary pl-2 pr-2 select-none [-webkit-app-region:drag]"
      >
        <ExitButton text={title} />
        <TitleBarControls showExportImport />
      </header>
    );
  } else {
    return (
      <header
        id="titlebar"
        className="fixed top-0 right-0 left-0 z-50 flex h-[var(--titlebar-height)] items-center gap-2 border-b border-border bg-secondary pl-2 pr-2 select-none [-webkit-app-region:drag]"
      >
        <ExitButton text={title} />
        <TitleBarControls />
      </header>
    );
  }
}
