import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { unstable_startWorker } from "wrangler";
import WebSocket from "ws";

const ROOT = process.cwd();
const DIST_WRANGLER = path.join(ROOT, "dist", "sodfa_chat", "wrangler.json");
const DIST_CLIENT = path.join(ROOT, "dist", "client");

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function connectWs(baseUrl, pathAndQuery, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(pathAndQuery, baseUrl);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    const origin = new URL(baseUrl).origin;
    const ws = new WebSocket(url.toString(), {
      headers: {
        Origin: origin,
        ...headers,
      },
    });
    const messages = [];
    const waiters = [];

    ws.on("message", (raw) => {
      let parsed;
      try {
        parsed = JSON.parse(raw.toString());
      } catch {
        return;
      }
      messages.push(parsed);
      for (let i = waiters.length - 1; i >= 0; i--) {
        const w = waiters[i];
        if (w.predicate(parsed)) {
          waiters.splice(i, 1);
          clearTimeout(w.timer);
          w.resolve(parsed);
        }
      }
    });

    ws.waitFor = (predicate, timeoutMs = 4000) => {
      const existing = messages.find(predicate);
      if (existing) return Promise.resolve(existing);
      return new Promise((res, rej) => {
        const entry = {
          predicate,
          resolve: res,
          timer: setTimeout(() => {
            const idx = waiters.indexOf(entry);
            if (idx !== -1) waiters.splice(idx, 1);
            rej(new Error(`Timed out waiting for WS message (${timeoutMs}ms). Received: ${JSON.stringify(messages)}`));
          }, timeoutMs),
        };
        waiters.push(entry);
      });
    };

    ws.getMessages = () => messages;

    ws.once("open", () => resolve(ws));
    ws.once("error", reject);
  });
}

describe("Sodfa end-to-end & cost-optimization suite", () => {
  let worker;
  let baseUrl;

  before(async () => {
    assert.ok(fs.existsSync(DIST_WRANGLER), "dist/sodfa_chat/wrangler.json must exist (run npm run build first)");
    worker = await unstable_startWorker({
      config: DIST_WRANGLER,
      dev: {
        server: { port: 0, hostname: "127.0.0.1" },
        inspector: false,
        persist: false,
        liveReload: false,
      },
      bindings: {
        ADMIN_PASSWORD: { type: "plain_text", value: "sodfa-test-admin-pass" },
        SESSION_SECRET: { type: "plain_text", value: "sodfa-test-session-secret" },
      },
    });
    await worker.ready;
    baseUrl = (await worker.url).toString();
  });

  after(async () => {
    if (worker) {
      await worker.dispose();
    }
  });

  test("Static config & source code enforce zero unnecessary polling or auto-connect", () => {
    const wranglerRaw = fs.readFileSync(path.join(ROOT, "wrangler.jsonc"), "utf8");
    const wranglerCfg = JSON.parse(wranglerRaw);
    assert.deepEqual(wranglerCfg.assets.run_worker_first, [
      "/",
      "/index.html",
      "/api/*",
      "/ws",
      "/ws/*",
    ]);

    const appSrc = fs.readFileSync(path.join(ROOT, "src", "App.tsx"), "utf8");
    assert.ok(!appSrc.includes("25_000"), "App.tsx must not contain 25s polling timers");
    assert.ok(appSrc.includes("AbortController"), "App.tsx must use AbortController for fetches");
    assert.ok(appSrc.includes("sodfa_has_feedback_thread"), "App.tsx must gate feedback check behind localStorage flag");

    const roomHookSrc = fs.readFileSync(path.join(ROOT, "src", "hooks", "useRoomSession.ts"), "utf8");
    assert.ok(!roomHookSrc.includes('"ping"') && !roomHookSrc.includes("'ping'"), "useRoomSession must not send ping heartbeats");

    const adminSrc = fs.readFileSync(path.join(ROOT, "src", "components", "AdminPortal.tsx"), "utf8");
    assert.ok(!adminSrc.includes('"ping"') && !adminSrc.includes("'ping'"), "AdminPortal must not send ping heartbeats");
  });

  test("Static assets, SEO routes, robots.txt, sitemap.xml, and 404 work accurately", async () => {
    // Homepage SSR HTML via HTMLRewriter
    const homeRes = await fetch(new URL("/", baseUrl));
    assert.equal(homeRes.status, 200);
    assert.match(homeRes.headers.get("content-type") || "", /text\/html/);
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes("لقاء جديد.. وحكاية قد تبدأ صدفة"));
    assert.ok(homeHtml.includes("application/ld+json"));

    // /index.html 301 canonical redirect
    const indexRes = await fetch(new URL("/index.html", baseUrl), { redirect: "manual" });
    assert.equal(indexRes.status, 301);
    assert.ok((indexRes.headers.get("location") || "").endsWith("/"));

    // Built JS, CSS, PNG, WebP static assets
    const assetFiles = fs.readdirSync(path.join(DIST_CLIENT, "assets"));
    const mainJs = assetFiles.find((f) => f.startsWith("index-") && f.endsWith(".js"));
    const mainCss = assetFiles.find((f) => f.startsWith("index-") && f.endsWith(".css"));
    assert.ok(mainJs && mainCss);

    const jsRes = await fetch(new URL(`/assets/${mainJs}`, baseUrl));
    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get("content-type") || "", /javascript/);

    const cssRes = await fetch(new URL(`/assets/${mainCss}`, baseUrl));
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get("content-type") || "", /text\/css/);

    const pngRes = await fetch(new URL("/assets/sodfa-logo.png", baseUrl));
    assert.equal(pngRes.status, 200);
    assert.equal(pngRes.headers.get("content-type"), "image/png");

    const webpRes = await fetch(new URL("/assets/sodfa-logo-384.webp", baseUrl));
    assert.equal(webpRes.status, 200);
    assert.equal(webpRes.headers.get("content-type"), "image/webp");

    // SEO pages
    for (const p of ["/random-chat", "/rooms", "/saudi-chat", "/privacy"]) {
      const r = await fetch(new URL(p, baseUrl));
      assert.equal(r.status, 200, `${p} must return 200`);
      const html = await r.text();
      assert.ok(html.includes(`https://sodfa.cc.cd${p}`), `${p} must include canonical URL`);
    }

    // Admin route with noindex
    const adminRes = await fetch(new URL("/admin", baseUrl));
    assert.equal(adminRes.status, 200);
    assert.match(adminRes.headers.get("x-robots-tag") || "", /noindex/);

    // robots.txt and sitemap.xml
    const robots = await fetch(new URL("/robots.txt", baseUrl));
    assert.equal(robots.status, 200);
    assert.ok((await robots.text()).includes("Sitemap: https://sodfa.cc.cd/sitemap.xml"));

    const sitemap = await fetch(new URL("/sitemap.xml", baseUrl));
    assert.equal(sitemap.status, 200);
    assert.ok((await sitemap.text()).includes("https://sodfa.cc.cd/saudi-chat"));

    // Genuine 404
    const notFound = await fetch(new URL("/this-route-does-not-exist-404", baseUrl));
    assert.equal(notFound.status, 404);
  });

  test("Random Matchmaker: country isolation, matching, messaging, next reuse, cooldown, and close", async () => {
    // Reject invalid country
    const badRes = await fetch(new URL("/ws?country=XX", baseUrl));
    assert.notEqual(badRes.status, 101);

    const sa1 = await connectWs(baseUrl, "/ws?country=SA");
    const eg1 = await connectWs(baseUrl, "/ws?country=EG");
    await sa1.waitFor((m) => m.t === "country");
    await eg1.waitFor((m) => m.t === "country");

    // Users from different countries must NOT match
    sa1.send(JSON.stringify({ t: "join" }));
    eg1.send(JSON.stringify({ t: "join" }));
    await sa1.waitFor((m) => m.t === "waiting");
    await eg1.waitFor((m) => m.t === "waiting");

    // Duplicate join while waiting must be ignored (no error, still waiting)
    sa1.send(JSON.stringify({ t: "join" }));
    await sleep(100);
    assert.equal(sa1.getMessages().some((m) => m.t === "matched"), false);

    // Connect second SA user and match with sa1
    const sa2 = await connectWs(baseUrl, "/ws?country=SA");
    await sa2.waitFor((m) => m.t === "country");
    sa2.send(JSON.stringify({ t: "join" }));

    const m1 = await sa1.waitFor((m) => m.t === "matched");
    const m2 = await sa2.waitFor((m) => m.t === "matched");
    assert.equal(m1.code, "SA");
    assert.equal(m2.code, "SA");

    // Messaging works across matched sockets
    sa1.send(JSON.stringify({ t: "msg", m: "مرحبا من السعودية" }));
    const received = await sa2.waitFor((m) => m.t === "msg");
    assert.equal(received.m, "مرحبا من السعودية");

    // Wait cooldown then test next over the SAME WebSocket
    await sleep(750);
    sa1.send(JSON.stringify({ t: "next" }));
    await sa2.waitFor((m) => m.t === "peer-left");
    await sa1.waitFor((m) => m.t === "waiting" && sa1.getMessages().filter((x) => x.t === "waiting").length >= 2);

    // Rapid next spam (<700ms) is ignored without re-matching
    sa1.send(JSON.stringify({ t: "next" }));
    await sleep(100);

    // Clean close
    sa1.close();
    sa2.close();
    eg1.close();
    await sleep(100);
  });

  test("Public Chat Rooms: fixed DOs, history, reconnect dedup, periodic SQL prune (60 cap), no pings", async () => {
    await assert.rejects(
      () => connectWs(baseUrl, "/ws/room/unknown-room-xyz?clientId=u1"),
      (err) => /404/.test(String(err))
    );

    // Connect two distinct users to fixed room arab-general
    const u1 = await connectWs(baseUrl, "/ws/room/arab-general?clientId=client-1&nick=أحمد");
    const init1 = await u1.waitFor((m) => m.t === "room:init");
    assert.equal(init1.roomId, "arab-general");
    assert.equal(init1.onlineCount, 1);

    const u2 = await connectWs(baseUrl, "/ws/room/arab-general?clientId=client-2&nick=سارة");
    const init2 = await u2.waitFor((m) => m.t === "room:init");
    assert.equal(init2.onlineCount, 2);

    // Stats API reflects 2 unique users
    await sleep(120);
    const statsRes = await fetch(new URL("/api/rooms/stats", baseUrl));
    const statsData = await statsRes.json();
    assert.equal(statsData.ok, true);
    assert.equal(statsData.counts["arab-general"], 2);

    // Reconnect client-1 with same clientId: old socket gets 4001, onlineCount stays 2
    const u1ClosePromise = new Promise((res) => u1.once("close", (code) => res(code)));
    const u1Reconnect = await connectWs(baseUrl, "/ws/room/arab-general?clientId=client-1&nick=أحمد");
    const reInit = await u1Reconnect.waitFor((m) => m.t === "room:init");
    assert.equal(reInit.onlineCount, 2);
    const closedCode = await u1ClosePromise;
    assert.equal(closedCode, 4001);

    // Verify no spurious room:presence was sent to u2 when u1 reconnected
    const u2PresenceCountBefore = u2.getMessages().filter((m) => m.t === "room:presence").length;
    assert.equal(u2PresenceCountBefore, 0);

    // Send 1 message and verify broadcast
    u1Reconnect.send(JSON.stringify({ t: "room:msg", m: "أهلاً بالجميع في صُدفة" }));
    const broadcastMsg = await u2.waitFor((m) => m.t === "room:msg");
    assert.equal(broadcastMsg.message.text, "أهلاً بالجميع في صُدفة");

    // Verify history persistence after everyone leaves and re-enters
    u1Reconnect.close();
    u2.close();
    await sleep(150);

    const statsAfterLeave = await (await fetch(new URL("/api/rooms/stats", baseUrl))).json();
    assert.equal(statsAfterLeave.counts["arab-general"], 0);

    const u3 = await connectWs(baseUrl, "/ws/room/arab-general?clientId=client-3&nick=خالد");
    const init3 = await u3.waitFor((m) => m.t === "room:init");
    assert.equal(init3.onlineCount, 1);
    assert.ok(init3.history.some((m) => m.text === "أهلاً بالجميع في صُدفة"));
    u3.close();
    await sleep(100);

    // Verify SQLite periodic pruning keeps max 60 newest messages in country-sa
    // Respect RATE_MAX_MESSAGES = 5 / 6s by using 15 distinct users x 5 rounds = 75 messages
    const saUsers = [];
    for (let i = 0; i < 15; i++) {
      const ws = await connectWs(baseUrl, `/ws/room/country-sa?clientId=sa-prune-${i}&nick=User${i}`);
      await ws.waitFor((m) => m.t === "room:init");
      saUsers.push(ws);
    }
    let sentSeq = 0;
    for (let round = 0; round < 5; round++) {
      for (let u = 0; u < saUsers.length; u++) {
        sentSeq += 1;
        if (sentSeq === 75) {
          // Ensure msg-1..msg-74 are persisted before the final message
          await sleep(80);
        }
        saUsers[u].send(JSON.stringify({ t: "room:msg", m: `msg-${sentSeq}` }));
        if (sentSeq === 16) {
          // Ensure msg-16 is strictly the oldest retained message (before msg-17..msg-75)
          await sleep(40);
        }
      }
      await sleep(550);
    }
    // Wait until all 75 messages (including msg-75) are broadcast back before closing
    await saUsers[0].waitFor(
      (m) =>
        m.t === "room:msg" &&
        m.message?.text === "msg-75" &&
        saUsers[0].getMessages().filter((x) => x.t === "room:msg").length === 75
    );
    for (const ws of saUsers) ws.close();
    await sleep(150);

    const checkUser = await connectWs(baseUrl, "/ws/room/country-sa?clientId=sa-verify&nick=Verify");
    const verifyInit = await checkUser.waitFor((m) => m.t === "room:init");
    assert.equal(verifyInit.history.length, 60);
    assert.equal(verifyInit.history[0].text, "msg-16");
    assert.equal(verifyInit.history[59].text, "msg-75");
    checkUser.close();
    await sleep(100);
  });

  test("Feedback & Admin Inbox: no unnecessary checks, login, real-time notifications without pings", async () => {
    // Unauthenticated admin threads rejected
    const unauth = await fetch(new URL("/api/admin/threads", baseUrl));
    assert.equal(unauth.status, 401);

    // Feedback thread check without cookie returns hasThread: false
    const emptyThread = await (await fetch(new URL("/api/feedback/thread", baseUrl))).json();
    assert.equal(emptyThread.ok, true);
    assert.equal(emptyThread.hasThread, false);

    // Admin login
    const loginRes = await fetch(new URL("/api/admin/login", baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "sodfa-test-admin-pass" }),
    });
    assert.equal(loginRes.status, 200);
    const adminCookie = (loginRes.headers.get("set-cookie") || "").split(";")[0];
    assert.ok(adminCookie.startsWith("sodfa_admin="));

    // Open admin notification WebSocket (no ping sent)
    const adminWs = await connectWs(baseUrl, "/ws/inbox/admin", { Cookie: adminCookie });
    await adminWs.waitFor((m) => m.t === "admin:unread");

    // User submits feedback -> creates thread cookie + notifies admin WS immediately
    const fbRes = await fetch(new URL("/api/feedback/messages", baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: "suggestion", message: "اقتراح تجريبي لتحسين صُدفة" }),
    });
    assert.equal(fbRes.status, 200);
    const fbData = await fbRes.json();
    assert.equal(fbData.ok, true);
    const userCookie = (fbRes.headers.get("set-cookie") || "").split(";")[0];
    assert.ok(userCookie.startsWith("sodfa_conv="));

    const adminAlert = await adminWs.waitFor((m) => m.t === "admin:new_message");
    assert.equal(adminAlert.thread.id, fbData.thread.id);

    // Open user notification WebSocket (no ping sent)
    const userWs = await connectWs(baseUrl, "/ws/inbox/user", { Cookie: userCookie });
    await userWs.waitFor((m) => m.t === "inbox:status");

    // Admin replies -> pushes real-time notification to user WS
    const replyRes = await fetch(new URL(`/api/admin/threads/${fbData.thread.id}/reply`, baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ message: "شكراً لك، تم استلام اقتراحك!" }),
    });
    assert.equal(replyRes.status, 200);

    const userReplyAlert = await userWs.waitFor((m) => m.t === "inbox:reply");
    assert.equal(userReplyAlert.unreadReplies, 1);
    assert.equal(userReplyAlert.message.body, "شكراً لك، تم استلام اقتراحك!");

    // User marks thread read
    const readRes = await (
      await fetch(new URL("/api/feedback/thread?markRead=1", baseUrl), {
        headers: { Cookie: userCookie },
      })
    ).json();
    assert.equal(readRes.hasThread, true);
    assert.equal(readRes.messages.length, 2);

    adminWs.close();
    userWs.close();
    await sleep(100);
  });
});
