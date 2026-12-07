#!/usr/bin/env node
// meta-whatsapp-cloud-api preflight: checks a business website, the way
// Meta's own crawler and an ordinary visitor would actually see it, for the
// facts Meta's business-verification wizard is about to ask about — BEFORE
// any time is spent inside that wizard. This is a check the skill runs
// itself; it is not a checklist for a person to go verify by hand.
//
// Run it once per candidate site, read every PASS/FAIL line, fix whatever
// fails (a footer line naming the legal business name and phone is usually
// the simplest fix), and rerun until every line reads PASS.
//
// No dependencies. Node 20+ (uses the built-in global fetch).
//
// Usage:
//   node preflight.mjs --url https://example.com \
//     --name "Legal Business Name Exactly As Typed Into Meta's Form" \
//     --phone "+1 555 123 4567" \
//     --email-domain example.com \
//     [--address "123 Main St, Springfield"]
//
// Exits 0 when every check passes, non-zero when any check fails.

import { argv, exit } from "node:process";

export const FB_CRAWLER_UA =
  "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)";
export const PLAIN_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 preflight-check";

const EXTRA_PATHS = ["/about", "/contact", "/privacy"];

const CHALLENGE_MARKERS = [
  "checking your browser",
  "cf-browser-verification",
  "captcha",
  "attention required",
  "access denied",
  "just a moment",
  "ddos protection by",
  "enable javascript and cookies",
];

export function parseArgs(args) {
  const out = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith("--")) {
      out[a.slice(2)] = args[i + 1];
      i++;
    }
  }
  return out;
}

export function reversedWords(name) {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return null;
  return [...words].reverse().join(" ");
}

function stripTags(html) {
  return html.replace(/<[^>]*>/g, " ");
}

function digitsOnly(value) {
  return value.replace(/[^\d]/g, "");
}

export function looksLikeChallenge(html, status) {
  if (status !== 200) return true;
  const lower = html.toLowerCase();
  return CHALLENGE_MARKERS.some((marker) => lower.includes(marker));
}

export function extractTitle(html) {
  const match = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return match ? match[1].trim() : "";
}

export function extractDescription(html) {
  const match = html.match(
    /<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i,
  );
  return match ? match[1].trim() : "";
}

export function hasPhonePlainText(html, phone) {
  // Strip every tag (attributes included) first, so a phone number that
  // only ever sits inside a tel: href — never rendered as visible text — is
  // not counted as "plain text."
  const visibleText = stripTags(html);
  const digitsWanted = digitsOnly(phone);
  const digitsInText = digitsOnly(visibleText);
  return digitsWanted.length > 0 && digitsInText.includes(digitsWanted);
}

export function hasPhoneAnywhere(html, phone) {
  const digitsWanted = digitsOnly(phone);
  const digitsInHtml = digitsOnly(html);
  return digitsWanted.length > 0 && digitsInHtml.includes(digitsWanted);
}

async function fetchPage(url, userAgent) {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": userAgent },
      redirect: "follow",
    });
    const body = await res.text();
    return { status: res.status, body, ok: true };
  } catch (err) {
    return { status: 0, body: "", ok: false, error: err.message };
  }
}

export function robotsBlocksFacebook(robotsBody) {
  const lines = robotsBody.split(/\r?\n/);
  const groups = [];
  let current = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();
    if (key === "user-agent") {
      // Consecutive "User-agent" lines (no rule line between them yet) share
      // the same group of rules that follows.
      if (!current || current.sawRule) {
        current = { agents: [], disallowAll: false, sawRule: false };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
    } else if (key === "disallow") {
      if (current) {
        current.sawRule = true;
        if (value === "/") current.disallowAll = true;
      }
    } else if (current) {
      current.sawRule = true;
    }
  }
  return groups.some(
    (g) =>
      g.disallowAll &&
      (g.agents.includes("*") ||
        g.agents.some((a) => a.includes("facebookexternalhit"))),
  );
}

async function checkRobots(baseUrl, lines) {
  const robotsUrl = new URL("/robots.txt", baseUrl).toString();
  const res = await fetchPage(robotsUrl, PLAIN_UA);
  if (!res.ok) {
    lines.push([
      true,
      `robots.txt: fetch failed (${res.error}) — treating as absent, nothing to block facebookexternalhit`,
    ]);
    return;
  }
  if (res.status === 404) {
    lines.push([
      true,
      "robots.txt: none found (404) — nothing to block facebookexternalhit",
    ]);
    return;
  }
  if (res.status !== 200) {
    lines.push([
      true,
      `robots.txt: fetch returned HTTP ${res.status} — treating as absent`,
    ]);
    return;
  }
  if (robotsBlocksFacebook(res.body)) {
    lines.push([
      false,
      'robots.txt: blocks facebookexternalhit (a Disallow rule under its own User-agent block, or a blanket "User-agent: *" + "Disallow: /")',
    ]);
  } else {
    lines.push([true, "robots.txt: does not block facebookexternalhit"]);
  }
}

export function runPageChecks(pageLabel, res, uaLabel, facts, lines) {
  const prefix = `${pageLabel} (${uaLabel})`;

  if (looksLikeChallenge(res.body, res.status)) {
    lines.push([
      false,
      `${prefix}: HTTP ${res.status || "no response"} — looks like a bot challenge or a non-200 response`,
    ]);
  } else {
    lines.push([
      true,
      `${prefix}: HTTP 200, no bot-challenge markers found`,
    ]);
  }

  const text = res.body || "";

  const nameFound = text.includes(facts.name);
  if (nameFound) {
    lines.push([
      true,
      `${prefix}: legal name found as a literal string: "${facts.name}"`,
    ]);
  } else {
    const reordered = reversedWords(facts.name);
    const reorderedFound = reordered ? text.includes(reordered) : false;
    const note = reorderedFound
      ? ` (a word-reordered variant was found instead: "${reordered}" — reported, not treated as a pass; whether Meta's own check accepts a reordered name is not established either way)`
      : "";
    lines.push([
      false,
      `${prefix}: legal name NOT found as a literal string: "${facts.name}"${note}`,
    ]);
  }

  const phonePlain = hasPhonePlainText(text, facts.phone);
  if (phonePlain) {
    lines.push([
      true,
      `${prefix}: phone number found as plain text: "${facts.phone}"`,
    ]);
  } else {
    const phoneAnywhere = hasPhoneAnywhere(text, facts.phone);
    const note = phoneAnywhere
      ? " (its digits were found, but only inside markup such as a tel: link's href, never in the page's own visible text)"
      : "";
    lines.push([
      false,
      `${prefix}: phone number NOT found as plain text: "${facts.phone}"${note}`,
    ]);
  }

  const domainFound = text.toLowerCase().includes(facts.emailDomain.toLowerCase());
  lines.push([
    domainFound,
    `${prefix}: business email domain ${domainFound ? "found" : "NOT found"} on the page: "${facts.emailDomain}"`,
  ]);

  const title = extractTitle(text);
  lines.push([
    title.length > 0,
    `${prefix}: <title> ${title.length > 0 ? `present: "${title}"` : "missing or empty"}`,
  ]);

  const description = extractDescription(text);
  lines.push([
    description.length > 0,
    `${prefix}: meta description ${description.length > 0 ? `present: "${description}"` : "missing or empty"}`,
  ]);
}

export async function runPreflight(facts, log = console.log) {
  const lines = [];

  log(`meta-whatsapp-cloud-api preflight — checking ${facts.url}`);
  log(
    `Legal name: "${facts.name}"  Phone: "${facts.phone}"  Email domain: "${facts.emailDomain}"` +
      (facts.address ? `  Address: "${facts.address}"` : ""),
  );
  log("");

  await checkRobots(facts.url, lines);

  const pages = [{ path: "/", label: "homepage" }];
  for (const path of EXTRA_PATHS) {
    const probeUrl = new URL(path, facts.url).toString();
    const probe = await fetchPage(probeUrl, PLAIN_UA);
    if (probe.status === 200) {
      pages.push({ path, label: path });
    }
  }

  for (const page of pages) {
    const pageUrl = new URL(page.path, facts.url).toString();
    const crawlerRes = await fetchPage(pageUrl, FB_CRAWLER_UA);
    runPageChecks(page.label, crawlerRes, "Facebook crawler UA", facts, lines);
    const plainRes = await fetchPage(pageUrl, PLAIN_UA);
    runPageChecks(page.label, plainRes, "plain UA", facts, lines);
  }

  let anyFail = false;
  for (const [pass, message] of lines) {
    log(`${pass ? "PASS" : "FAIL"}  ${message}`);
    if (!pass) anyFail = true;
  }

  log("");
  log(
    anyFail
      ? "RESULT: FAIL — fix the lines above and rerun before opening Meta's business-verification wizard."
      : "RESULT: PASS — safe to proceed to Meta's business-verification wizard.",
  );

  return anyFail ? 1 : 0;
}

async function main() {
  const args = parseArgs(argv.slice(2));
  const required = ["url", "name", "phone", "email-domain"];
  const missing = required.filter((key) => !args[key]);
  if (missing.length > 0) {
    console.error(
      `Missing required argument(s): ${missing.map((m) => `--${m}`).join(", ")}\n` +
        'Usage: node preflight.mjs --url <https://example.com> --name "<legal business name>" --phone "<phone>" --email-domain <domain> [--address "<address line>"]',
    );
    exit(2);
    return;
  }

  const facts = {
    url: args.url.replace(/\/+$/, ""),
    name: args.name,
    phone: args.phone,
    emailDomain: args["email-domain"],
    address: args.address || null,
  };

  const exitCode = await runPreflight(facts);
  exit(exitCode);
}

// Only run when invoked directly (`node preflight.mjs ...`), not when
// imported by the test file.
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
