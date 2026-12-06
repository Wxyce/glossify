import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";

export function Sentence({ base, translated }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <p
            className="text-muted-foreground"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
          >
            {base}
          </p>
        }
      />
      <TooltipContent side="bottom">{translated}</TooltipContent>
    </Tooltip>
  );
}
