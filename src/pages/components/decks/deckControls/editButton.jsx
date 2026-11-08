import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

export function EditButton({ onEdit }) {
  return <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>;
}
