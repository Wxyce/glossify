import {
  Select,
  SelectContent,
  SelectItem,
  SelectValue,
  SelectGroup,
  SelectTrigger,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { useState, useEffect } from "react";

const INTERFACE_SIZES = [
  { label: "50%", value: 0.5 },
  { label: "75%", value: 0.75 },
  { label: "100%", value: 1 },
  { label: "125%", value: 1.25 },
  { label: "150%", value: 1.5 },
  { label: "175%", value: 1.75 },
  { label: "200%", value: 2 },
];

export function InterfaceSize() {
  const [size, setSize] = useState(1);
  const [isSaving, setIsSaving] = useState(false);

  const handleSelectChange = async (value) => {
    if (size == value || value == null) {
      return;
    }

    setIsSaving(true);

    try {
      const savedSize = await window.api.saveInterfaceSize(value);
      setSize(savedSize);
    } catch (error) {
      return error;
      toast.add({
        title: "Could not save interface scale",
        description: error?.message ?? String(error),
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadInterfaceSize = async () => {
      try {
        const interfaceSize = await window.api.getInterfaceSize();
        if (!cancelled) setSize(interfaceSize);
      } catch (error) {
        if (cancelled) return;

        console.error("could not load interface size", error);
        toast.add({
          title: "Could not load interface scale",
          description: error?.message ?? String(error),
          type: "error",
        });
      }
    };

    loadInterfaceSize();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-row items-center justify-between">
      <h2>Interface Scale</h2>
      <Select
        items={INTERFACE_SIZES}
        value={size}
        onValueChange={handleSelectChange}
        disabled={isSaving}
      >
        <SelectTrigger>
          <SelectValue placeholder="Interface scale"></SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {INTERFACE_SIZES.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
