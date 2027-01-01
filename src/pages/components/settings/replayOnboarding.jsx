import { Button } from "@/components/ui/button";
import { useReplayOnboarding } from "@/pages/onboarding";

export function ReplayOnboarding() {
  const replayOnboarding = useReplayOnboarding();

  return (
    <div className="flex flex-col p-2 px-4 gap-2 rounded-xl border border-border">
      <h2>Onboarding</h2>
      <Button variant="outline" onClick={replayOnboarding}>
        Replay onboarding
      </Button>
    </div>
  );
}
