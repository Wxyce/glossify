import { DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useEffect, useState } from "react";

export default function ModelSelect() {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const getOllamaModels = async () => {
    setIsLoading(true);
    try {
      const ollamaModels = await window.api.getModels();

      if (!ollamaModels.success) {
        throw new Error("failure to fetch models");
      }

      setModels(ollamaModels.list.models);

      console.log(ollamaModels.list);
    } catch (error) {
      console.log(error);
    } finally {
      setIsLoading(false);
    }
  };

  //loading models
  useEffect(() => {
    const init = async () => {
      getOllamaModels();
      const selected = await window.api.getSelectedModel();

      setSelectedModel(selected || "");
    };

    init();
  }, []);

  const handleModelSelect = (selectedModel) => {
    window.api.saveSelectedModel(selectedModel);
    setSelectedModel(selectedModel);
  };

  return (
    <>
      {isLoading ? (
        <p className="shimmer">Loading models...</p>
      ) : (
        <select
          value={selectedModel}
          onChange={(event) => handleModelSelect(event.target.value)}
        >
          {models?.map((item) => (
            <option key={item.name} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
      )}

      <button onClick={getOllamaModels} disabled={isLoading}>
        {isLoading ? "Loading" : "Reload"}
      </button>
    </>
  );
}
