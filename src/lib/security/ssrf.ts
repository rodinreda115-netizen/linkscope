import dns from "node:dns/promises";
import net from "node:net";

// A shortener is a machine that tells browsers where to go. If it happily
// accepts http://127.0.0.1:8080 or http://169.254.169.254, it becomes a tool for
// reaching things the visitor could never reach on their own.
export type DestinationCheck =
  | { ok: true; url: URL }
  | { ok: false; reason: string };

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "instance-data",
]);

const BLOCKED_TLDS = [".local", ".internal", ".localdomain", ".home.arpa"];

function isPrivateIPv4(address: string): boolean {
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true; // link-local, cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT
  if (a >= 224) return true; // multicast and reserved
  return false;
}

function isPrivateIPv6(address: string): boolean {
  const value = address.toLowerCase();
  if (value === "::1" || value === "::") return true;
  if (value.startsWith("fe80")) return true; // link-local
  if (value.startsWith("fc") || value.startsWith("fd")) return true; // unique local
  if (value.startsWith("::ffff:")) {
    const mapped = value.slice("::ffff:".length);
    if (net.isIPv4(mapped)) return isPrivateIPv4(mapped);
  }
  return false;
}

export function isPrivateAddress(address: string): boolean {
  if (net.isIPv4(address)) return isPrivateIPv4(address);
  if (net.isIPv6(address)) return isPrivateIPv6(address);
  return true;
}

export async function checkDestination(raw: string): Promise<DestinationCheck> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: "That does not look like a URL" };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, reason: "Only http and https links are allowed" };
  }
  if (url.username || url.password) {
    return { ok: false, reason: "A URL with a username or password is not allowed" };
  }
  if (url.href.length > 2048) {
    return { ok: false, reason: "That URL is too long (2048 characters max)" };
  }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");

  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return { ok: false, reason: "That host is not allowed" };
  }
  if (BLOCKED_TLDS.some((tld) => hostname.endsWith(tld))) {
    return { ok: false, reason: "That host is not allowed" };
  }
  if (!hostname.includes(".") && !net.isIP(hostname)) {
    return { ok: false, reason: "That host is not a public domain" };
  }

  if (net.isIP(hostname)) {
    if (isPrivateAddress(hostname)) {
      return { ok: false, reason: "Private and internal addresses are not allowed" };
    }
    return { ok: true, url };
  }

  // Resolve the name and check every address it points at, not just the first:
  // a hostile DNS answer can mix a public address with a private one.
  let addresses: string[];
  try {
    const records = await dns.lookup(hostname, { all: true, verbatim: true });
    addresses = records.map((record) => record.address);
  } catch {
    return { ok: false, reason: "That domain could not be resolved" };
  }

  if (addresses.length === 0) {
    return { ok: false, reason: "That domain could not be resolved" };
  }
  if (addresses.some((address) => isPrivateAddress(address))) {
    return { ok: false, reason: "That domain points to a private address" };
  }

  return { ok: true, url };
}
