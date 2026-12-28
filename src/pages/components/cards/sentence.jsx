import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";

export function Sentence({ base, translated, generating }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<p className="text-muted-foreground">{base}</p>}
      />
      <TooltipContent side="bottom">{translated}</TooltipContent>
    </Tooltip>
  );
}
