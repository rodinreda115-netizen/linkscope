import crypto from "node:crypto";

// No 0/O, 1/l/I: a short link gets read out loud and typed by hand.
const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";

export const SLUG_LENGTH = 7;
export const SLUG_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

// Paths the app already uses. A link may not take one of these as its slug,
// otherwise /r/<slug> and the app route would collide.
export const RESERVED_SLUGS = new Set([
  "api",
  "r",
  "dashboard",
  "admin",
  "login",
  "register",
  "logout",
  "health",
  "links",
  "settings",
  "analytics",
  "static",
  "_next",
]);

export function randomSlug(length = SLUG_LENGTH): string {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return out;
}

export function checkCustomSlug(slug: string): string | null {
  if (!SLUG_PATTERN.test(slug)) {
    return "Slug must be 3 to 32 characters: letters, numbers, - or _";
  }
  if (RESERVED_SLUGS.has(slug.toLowerCase())) {
    return "That slug is reserved by the app";
  }
  return null;
}
