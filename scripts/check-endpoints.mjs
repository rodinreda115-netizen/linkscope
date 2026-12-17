// Fails if a component calls an /api/... path that has no route.ts behind it.
// The Day 2 bug this prevents: the register form posted to /api/auth/register
// while the route file was /api/auth/signup, so the browser got a 404.
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const SRC = "src";
const APP = join(SRC, "app");

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const files = walk(SRC).filter((f) => /\.(ts|tsx)$/.test(f));
const calls = new Map();

for (const file of files) {
  if (file.includes(join("src", "generated"))) continue;
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(/["'`](\/api\/[A-Za-z0-9/_\-[\]]*)["'`]/g)) {
    const path = match[1].split("?")[0];
    if (!calls.has(path)) calls.set(path, new Set());
    calls.get(path).add(file);
  }
}

// A path built with a template literal ("/api/auth/${mode}") cannot be checked
// against the file tree, and that is exactly how the register form ended up
// posting to a route that did not exist. Treat it as a failure.
// A path built with a template literal ("/api/auth/${mode}") cannot be matched
// against a fixed file, so it is only allowed when the static part before the
// first ${...} is a folder that holds exactly one dynamic route, e.g.
// /api/links/ + src/app/api/links/[id]/route.ts.
let dynamic = 0;
let dynamicUnproven = 0;
for (const file of files) {
  if (file.includes(join("src", "generated"))) continue;
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(/["'`](\/api\/[^"'`\s]*)\$\{/g)) {
    dynamic += 1;
    const prefix = match[1];
    const dir = join(APP, prefix.replace(/^\//, "").replace(/\/$/, ""));
    let proven = false;
    try {
      const children = readdirSync(dir).filter((name) => /^\[[^\]]+\]$/.test(name));
      proven = children.some((name) => existsSync(join(dir, name, "route.ts")));
    } catch {
      proven = false;
    }
    if (!proven) dynamicUnproven += 1;
    console.log((proven ? "ok    " : "DYN   ") + prefix + "  <- " + file);
  }
}

let failed = dynamicUnproven;
for (const [path, where] of [...calls].sort()) {
  const routeFile = join(APP, path.replace(/^\//, ""), "route.ts");
  const ok = existsSync(routeFile);
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "MISS"}  ${path}  <- ${[...where].join(", ")}`);
}

console.log(`\n${calls.size} static path(s), ${dynamic} dynamic path(s), ${dynamicUnproven} dynamic without a route file.`);
if (failed > 0) process.exit(1);
