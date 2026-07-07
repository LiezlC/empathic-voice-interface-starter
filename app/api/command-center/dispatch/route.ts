import { NextRequest, NextResponse } from "next/server";

const DEFAULT_COMMAND_CENTER_URL = "http://127.0.0.1:8765";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const task = typeof body.task === "string" ? body.task.trim() : "";
  const run = Boolean(body.run);
  const dryRun = body.dry_run !== false;

  if (!task) {
    return NextResponse.json({ status: "error", error: "No voice note was supplied." }, { status: 400 });
  }

  const baseUrl = process.env.AGENT_COMMAND_CENTER_URL || DEFAULT_COMMAND_CENTER_URL;
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/dispatch-task`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ task, run, dry_run: dryRun }),
  });

  const payload = await response.json().catch(() => ({
    status: "error",
    error: "Command center returned a non-JSON response.",
  }));

  return NextResponse.json(payload, { status: response.ok ? 200 : 502 });
}
