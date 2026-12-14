import bcrypt from "bcryptjs";

// Cost 12: ~200-300ms per hash on a normal laptop. Slow enough to make offline
// guessing expensive, fast enough for a login form.
const ROUNDS = 12;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
