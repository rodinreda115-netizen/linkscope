// Hand-rolled user-agent reading: no dependency, and the rules are visible.
// Bots are detected first, because a bot that looks like Chrome is still a bot.

const BOT_PATTERNS: Array<[RegExp, string]> = [
  [/googlebot/i, "googlebot"],
  [/bingbot/i, "bingbot"],
  [/yandex(bot)?/i, "yandexbot"],
  [/duckduckbot/i, "duckduckbot"],
  [/baiduspider/i, "baiduspider"],
  [/ahrefs|semrush|mj12bot|dotbot|petalbot/i, "seo-crawler"],
  [/facebookexternalhit|facebookcatalog/i, "facebook-preview"],
  [/twitterbot/i, "twitterbot"],
  [/linkedinbot/i, "linkedinbot"],
  [/slackbot|slack-imgproxy/i, "slackbot"],
  [/discordbot/i, "discordbot"],
  [/telegrambot/i, "telegrambot"],
  [/whatsapp/i, "whatsapp-preview"],
  [/skypeuripreview/i, "skype-preview"],
  [/uptimerobot|pingdom|statuscake|site24x7/i, "uptime-monitor"],
  [/headlesschrome/i, "headless-chrome"],
  [/lighthouse|pagespeed/i, "lighthouse"],
  [/curl\/|wget\/|python-requests|python-urllib|go-http-client|java\/|okhttp|axios\/|node-fetch|undici/i, "http-client"],
  [/bot\b|crawler|spider|scraper/i, "generic-bot"],
];

export function detectBot(userAgent: string | null): { isBot: boolean; reason: string | null } {
  if (!userAgent || userAgent.trim() === "") {
    // An empty user agent is not a browser. Almost every real visitor sends one.
    return { isBot: true, reason: "empty-ua" };
  }
  for (const [pattern, reason] of BOT_PATTERNS) {
    if (pattern.test(userAgent)) return { isBot: true, reason };
  }
  return { isBot: false, reason: null };
}

export function parseUserAgent(userAgent: string | null): {
  browser: string | null;
  os: string | null;
  deviceType: string | null;
} {
  if (!userAgent) return { browser: null, os: null, deviceType: null };

  let browser: string | null = null;
  if (/edg\//i.test(userAgent)) browser = "Edge";
  else if (/opr\/|opera/i.test(userAgent)) browser = "Opera";
  else if (/firefox\//i.test(userAgent)) browser = "Firefox";
  else if (/chrome\//i.test(userAgent) || /crios\//i.test(userAgent)) browser = "Chrome";
  else if (/safari\//i.test(userAgent)) browser = "Safari";

  let os: string | null = null;
  if (/windows nt/i.test(userAgent)) os = "Windows";
  else if (/android/i.test(userAgent)) os = "Android";
  else if (/iphone|ipad|ipod/i.test(userAgent)) os = "iOS";
  else if (/mac os x/i.test(userAgent)) os = "macOS";
  else if (/linux/i.test(userAgent)) os = "Linux";

  let deviceType: string | null = "desktop";
  if (/ipad|tablet/i.test(userAgent)) deviceType = "tablet";
  else if (/mobi|android|iphone/i.test(userAgent)) deviceType = "mobile";

  return { browser, os, deviceType };
}
