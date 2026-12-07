import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { runPreflight } from "./preflight.mjs";

// These tests call runPreflight() directly, in-process, against a real local
// http server with fixture HTML — they exercise the exact fetch/parse logic
// the CLI uses, served honest HTML a browser or a crawler would actually
// receive. (Deliberately not spawned as a child process: a child process in
// this environment cannot reach a server the parent process opened, which
// has nothing to do with the preflight logic itself.)

const LEGAL_NAME = "Smith Jordan";
const PHONE = "+1 555 010 2030";
const EMAIL_DOMAIN = "example.com";

function page({ title = "Example Business", description = "An example business.", body }) {
  return `<!doctype html><html><head><title>${title}</title><meta name="description" content="${description}"></head><body>${body}</body></html>`;
}

function startServer(handler) {
  return new Promise((resolve) => {
    const server = createServer(handler);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        server,
        url: `http://127.0.0.1:${port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

async function run(url, overrides = {}) {
  const lines = [];
  const log = (msg) => lines.push(msg);
  const exitCode = await runPreflight(
    {
      url,
      name: overrides.name || LEGAL_NAME,
      phone: overrides.phone || PHONE,
      emailDomain: overrides.emailDomain || EMAIL_DOMAIN,
      address: overrides.address || null,
    },
    log,
  );
  return { exitCode, stdout: lines.join("\n") };
}

test("passes every check against a page carrying the name, the phone as text, and the email domain", async () => {
  const { url, close } = await startServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(
      page({
        body: `<footer>${LEGAL_NAME} &middot; ${PHONE} &middot; contact@${EMAIL_DOMAIN}</footer>`,
      }),
    );
  });

  try {
    const { exitCode, stdout } = await run(url);
    assert.equal(exitCode, 0, `expected a clean result, got:\n${stdout}`);
    assert.match(
      stdout,
      /PASS {2}homepage \(Facebook crawler UA\): legal name found as a literal string/,
    );
    assert.match(stdout, /PASS {2}homepage \(plain UA\): phone number found as plain text/);
    assert.match(stdout, /RESULT: PASS/);
  } finally {
    await close();
  }
});

test("reports a word-reordered name instead of silently passing or silently failing", async () => {
  const reordered = "Jordan Smith"; // LEGAL_NAME is "Smith Jordan"
  const { url, close } = await startServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(
      page({
        body: `<footer>${reordered} &middot; ${PHONE} &middot; contact@${EMAIL_DOMAIN}</footer>`,
      }),
    );
  });

  try {
    const { exitCode, stdout } = await run(url);
    assert.equal(exitCode, 1, `expected a failing result, got:\n${stdout}`);
    assert.match(
      stdout,
      /FAIL {2}homepage \(Facebook crawler UA\): legal name NOT found as a literal string: "Smith Jordan" \(a word-reordered variant was found instead: "Jordan Smith"/,
    );
    // The reorder note must never claim Meta itself matches either order.
    assert.doesNotMatch(stdout, /Meta('s own check)? (accepts|matches) a reordered name\b(?!.*not established)/i);
  } finally {
    await close();
  }
});

test("catches a phone that only exists inside a tel: link, never as visible text", async () => {
  const { url, close } = await startServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(
      page({
        body: `<p>${LEGAL_NAME}</p><a href="tel:${PHONE.replace(/[^\d+]/g, "")}">Call us</a><p>contact@${EMAIL_DOMAIN}</p>`,
      }),
    );
  });

  try {
    const { exitCode, stdout } = await run(url);
    assert.equal(exitCode, 1, `expected a failing result, got:\n${stdout}`);
    assert.match(
      stdout,
      /FAIL {2}homepage \(Facebook crawler UA\): phone number NOT found as plain text: ".*" \(its digits were found, but only inside markup such as a tel: link/,
    );
  } finally {
    await close();
  }
});

test("flags a bot challenge instead of reading its body as the real page", async () => {
  const { url, close } = await startServer((req, res) => {
    res.writeHead(403, { "Content-Type": "text/html" });
    res.end("<html><body>Access Denied — please complete the CAPTCHA to continue.</body></html>");
  });

  try {
    const { exitCode, stdout } = await run(url);
    assert.equal(exitCode, 1, `expected a failing result, got:\n${stdout}`);
    assert.match(
      stdout,
      /FAIL {2}homepage \(Facebook crawler UA\): HTTP 403 — looks like a bot challenge or a non-200 response/,
    );
  } finally {
    await close();
  }
});

test("fails when robots.txt blocks facebookexternalhit", async () => {
  const { url, close } = await startServer((req, res) => {
    if (req.url === "/robots.txt") {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("User-agent: facebookexternalhit\nDisallow: /\n");
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(
      page({
        body: `<footer>${LEGAL_NAME} &middot; ${PHONE} &middot; contact@${EMAIL_DOMAIN}</footer>`,
      }),
    );
  });

  try {
    const { exitCode, stdout } = await run(url);
    assert.equal(exitCode, 1, `expected a failing result, got:\n${stdout}`);
    assert.match(stdout, /FAIL {2}robots\.txt: blocks facebookexternalhit/);
  } finally {
    await close();
  }
});
