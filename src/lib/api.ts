import { NextResponse } from "next/server";

// One error shape for the whole API: { error: { code, message } }.
// No stack traces, no database messages, nothing an attacker can learn from.
export function apiError(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
