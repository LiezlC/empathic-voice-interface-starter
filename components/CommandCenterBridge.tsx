"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useVoice } from "@humeai/voice-react";
import { Button } from "./ui/button";

type DispatchResult = {
  status?: string;
  recommended_agent?: string;
  selected_skills?: string[];
  reason?: string;
  suggested_prompt?: string;
  route?: {
    recommended_agent?: string;
    selected_skills?: string[];
    reason?: string;
    suggested_prompt?: string;
  };
  agent_result?: unknown;
  error?: string;
  error_type?: string;
};

export default function CommandCenterBridge() {
  const { messages } = useVoice();
  const [autoRoute, setAutoRoute] = useState(true);
  const [runDry, setRunDry] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DispatchResult | null>(null);
  const [lastError, setLastError] = useState("");
  const lastSentRef = useRef("");

  const latestUserMessage = useMemo(() => {
    const userMessages = messages.filter((msg) => msg.type === "user_message");
    const latest = userMessages[userMessages.length - 1];
    return latest?.message.content?.trim() || "";
  }, [messages]);

  useEffect(() => {
    if (!autoRoute || !latestUserMessage || latestUserMessage === lastSentRef.current) {
      return;
    }
    const timer = window.setTimeout(() => {
      void dispatch(latestUserMessage);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [autoRoute, latestUserMessage]);

  async function dispatch(text: string) {
    if (!text || busy) {
      return;
    }
    setBusy(true);
    setLastError("");
    lastSentRef.current = text;
    try {
      const response = await fetch("/api/command-center/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: text, run: runDry, dry_run: true }),
      });
      const payload = (await response.json()) as DispatchResult;
      setResult(payload);
      if (!response.ok) {
        setLastError(payload.error || "Command center bridge failed.");
      }
    } catch (error) {
      setLastError(error instanceof Error ? error.message : "Command center bridge failed.");
    } finally {
      setBusy(false);
    }
  }

  const route = result?.route ?? result;
  const agent = route?.recommended_agent;
  const skills = route?.selected_skills ?? [];

  return (
    <section className="fixed left-4 right-4 top-20 z-40 mx-auto max-w-5xl rounded-lg border-2 border-border bg-card/95 p-4 shadow-lg backdrop-blur">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-bold leading-tight">Command Center</h2>
          <p className="mt-1 text-base text-muted-foreground">
            Routes your spoken turns to the right specialist workflow.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={autoRoute ? "default" : "secondary"}
            onClick={() => setAutoRoute((value) => !value)}
          >
            {autoRoute ? "Auto Route On" : "Auto Route Off"}
          </Button>
          <Button
            type="button"
            variant={runDry ? "default" : "secondary"}
            onClick={() => setRunDry((value) => !value)}
          >
            {runDry ? "Dry Run On" : "Route Only"}
          </Button>
          <Button
            type="button"
            disabled={!latestUserMessage || busy}
            onClick={() => dispatch(latestUserMessage)}
          >
            {busy ? "Sending..." : "Send Last Note"}
          </Button>
        </div>
      </div>

      <div className="mt-3 grid gap-2 text-base md:grid-cols-[1fr_2fr]">
        <div className="rounded-md border border-border bg-background p-3">
          <div className="font-bold">Latest voice note</div>
          <p className="mt-1 max-h-24 overflow-auto text-muted-foreground">
            {latestUserMessage || "Start the call and speak. Your latest user turn will appear here."}
          </p>
        </div>
        <div className="rounded-md border border-border bg-background p-3">
          <div className="font-bold">{agent ? `Route: ${agent}` : "No route yet"}</div>
          {route?.reason ? <p className="mt-1 text-muted-foreground">{route.reason}</p> : null}
          {skills.length ? (
            <p className="mt-1 text-muted-foreground">Skills: {skills.join(", ")}</p>
          ) : null}
          {lastError ? <p className="mt-1 text-destructive">{lastError}</p> : null}
        </div>
      </div>
    </section>
  );
}
