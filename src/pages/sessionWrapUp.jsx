import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ConfettiSideCannons } from "./components/confetti";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import {
  CircleQuestionMark,
  Clock,
  Goal,
  Home,
  RotateCcw,
  TriangleAlertIcon,
} from "lucide-react";

import { LANGUAGES } from "@/constants/languages";

export function WrapUp() {
  const navigate = useNavigate();
  const { deckid } = useParams();

  //use location to get the sessionid and studied card ids
  const location = useLocation();
  const { sessionId, cardIds } = location.state || {};

  //storing data from session
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [language, setLanguage] = useState("");
  const [time, setTime] = useState(0);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(Boolean(sessionId));

  const getLanguageName = (langCode) => {
    return LANGUAGES.find((lang) => lang.code === langCode)?.name;
  };

  //automatically starting the confetti once the session is loaded
  useEffect(() => {
    if (loading || error) return;
    return ConfettiSideCannons();
  }, [loading, error]);

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Exit wrap-up");
      window.api.updateTitleType("wrapup");
    }
  }, []);

  const sessionWrapUp = async (sessionId) => {
    setLoading(true);
    setError(null);

    try {
      //if the session has not ended before just end it here
      const session = await window.api.getSession(sessionId);
      await window.api.endSession(sessionId);

      if (!session) {
        setError("Could not load this study session.");
        return;
      }

      //updating data
      setCorrect(Number(session.correct) || 0);
      setTotal(Number(session.total) || 0);
      setLanguage(session.language || "");

      const startedAt = Number(session.started_at) || 0;
      const endedAt = Number(session.ended_at) || Math.floor(Date.now() / 1000);

      setTime(startedAt ? Math.max(0, endedAt - startedAt) : 0);
    } catch (err) {
      console.error("failed to load session wrap up", err);
      setError("Could not load this study session.");
    } finally {
      setLoading(false);
    }
  };

  //automatically loading session info
  useEffect(() => {
    if (!sessionId) {
      setError("No study session was found for this wrap up.");
      setLoading(false);
      return;
    }

    sessionWrapUp(sessionId);
  }, [sessionId]);

  //parsing the time into a readable format
  const parseTime = (value) => {
    if (!Number.isFinite(value) || value <= 0) return "—";

    const minutes = Math.floor(value / 60);
    const seconds = Math.floor(value % 60);

    const paddedMinutes = String(minutes).padStart(2, "0");
    const paddedSeconds = String(seconds).padStart(2, "0");

    return `${paddedMinutes}:${paddedSeconds}`;
  };

  //parse accuracy
  const parseAccuracy = (correct, total) => {
    const safeTotal = Number(total) || 0;

    if (safeTotal <= 0) return "0.0%";

    return `${(((Number(correct) || 0) / safeTotal) * 100).toFixed(1)}%`;
  };

  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-8">
      {loading ? (
        <>
          <div>
            <Spinner />
            <h1 className="shimmer">loading session...</h1>
          </div>
        </>
      ) : error ? (
        <>
          <div className="flex flex-row items-center justify-center gap-2">
            <TriangleAlertIcon />
            <p>{error}</p>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col items-center justify-center gap-2">
            <h1 className="text-lg">Studying session {sessionId} complete!</h1>
            <h2 className="text-muted-foreground">
              Amazing job studying {getLanguageName(language)}! lets review your
              progress.
            </h2>
          </div>
          <div className="flex flex-col justify-center gap-4">
            <div className="flex flex-row gap-2">
              <Goal />
              {parseAccuracy(correct, total)}
            </div>
            <div className="flex flex-row gap-2">
              <CircleQuestionMark />
              {total}
            </div>
            <div className="flex flex-row gap-2">
              <Clock />
              {parseTime(time)}
            </div>
          </div>
        </>
      )}
      <div className="flex flex-row items-center justify-center gap-4">
        <Button
          variant="outline"
          onClick={() =>
            navigate(
              `/practice/${deckid}`,
              Array.isArray(cardIds) && cardIds.length > 0
                ? { state: { redoCardIds: cardIds } }
                : undefined,
            )
          }
        >
          <RotateCcw />
          Redo
        </Button>
        <Button onClick={() => navigate("/")}>
          <Home />
          Home
        </Button>
      </div>
    </div>
  );
}
