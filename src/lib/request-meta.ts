import crypto from "node:crypto";

// We never store a raw IP. We store a hash salted with a secret AND the date,
// so the same visitor cannot be followed across days.
export function ipHashFrom(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip");
  if (!ip) return null;

  const salt = process.env.IP_HASH_SALT ?? "dev-only-salt";
  const day = new Date().toISOString().slice(0, 10);
  return crypto.createHash("sha256").update(`${ip}:${salt}:${day}`).digest("hex");
}

export function userAgentFrom(request: Request): string | null {
  return request.headers.get("user-agent");
}
