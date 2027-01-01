import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroupButton } from "@/components/ui/input-group";
import { ChevronDownIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { toast } from "@/components/ui/toast";

export default function ModelSelect() {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const getOllamaModels = async (isStale = () => false) => {
    if (isStale()) return;
    setIsLoading(true);
    try {
      const ollamaModels = await window.api.getModels();
      if (isStale()) return;

      if (!ollamaModels.success) {
        toast.add({
          id: "ollama-models-unavailable",
          type: "warning",
          description:
            "Could not load Ollama models. Make sure Ollama is open.",
        });
        throw new Error("failure to fetch models");
      }

      setModels(ollamaModels.list.models);

      console.log(ollamaModels.list);
    } catch (error) {
      if (!isStale()) console.log(error);
    } finally {
      if (!isStale()) setIsLoading(false);
    }
  };

  //loading models
  useEffect(() => {
    let cancelled = false;
    const isStale = () => cancelled;

    const init = async () => {
      getOllamaModels(isStale);
      const selected = await window.api.getSelectedModel();
      if (isStale()) return;

      setSelectedModel(selected || "");
    };

    init();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleModelSelect = async (selectedModel) => {
    try {
      await window.api.saveSelectedModel(selectedModel);
      setSelectedModel(selectedModel);
    } catch (error) {
      console.error("Could not save selected model", error);
      toast.add({
        title: "Could not save model",
        description: error?.message ?? String(error),
        type: "error",
      });
    }
  };

  return (
    <div className="flex flex-row justify-between items-center">
      <h1>Chat Model</h1>
      {isLoading ? (
        <p className="shimmer">Loading models...</p>
      ) : models.length === 0 ? (
        <Button variant="ghost" onClick={() => getOllamaModels()}>
          Reload
        </Button>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger render={<InputGroupButton size="sm" />}>
            {selectedModel}
            <ChevronDownIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuRadioGroup
              value={selectedModel}
              onValueChange={handleModelSelect}
            >
              {models.map((item) => (
                <DropdownMenuRadioItem
                  key={item.name}
                  value={item.name}
                  closeOnClick
                >
                  {item.name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
