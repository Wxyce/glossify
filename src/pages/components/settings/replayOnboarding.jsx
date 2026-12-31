import { Button } from "@/components/ui/button";
import { useReplayOnboarding } from "@/pages/onboarding";

export function ReplayOnboarding() {
  const replayOnboarding = useReplayOnboarding();

  return (
    <div className="flex flex-row justify-between items-center">
      <h2>Onboarding</h2>
      <Button variant="outline" onClick={replayOnboarding}>
        Replay onboarding
      </Button>
    </div>
  );
}
