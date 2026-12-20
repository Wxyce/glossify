import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectGroup,
  SelectValue,
} from "@/components/ui/select";

const items = [
  { label: "Whisper", value: "whisper" },
  { label: "Onnx", value: "onnx" },
];

export function VoiceSelector() {
  return (
    <div className="flex flex-row justify-between items-center">
      <h1>Theme</h1>
      <Select items={items}>
        <SelectTrigger>
          <SelectValue placeholder="Model" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {items.map((item) => (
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
