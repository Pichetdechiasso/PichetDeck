import { chromium } from "../src/web/node_modules/playwright/index.mjs";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";

import assert from "node:assert/strict";
const version = process.argv[2] || "0.8.0",
  latest = version === "0.8.0";
const root = mkdtempSync(tmpdir() + "/deck-bench-"),
  file = root + "/deck.json";
const pad = (kind, name, width, height, cell, color, icon) => ({
  kind,
  name,
  width,
  height,
  cell,
  color,
  icon,
  id: kind,
  version: 1,
  mode: "once",
  sound: "",
  gain: 80,
  action: "play",
  target: 0,
});
const pads = [
  pad("obsPreview", "Retour OBS", 3, 2, 1, "#ff722f", "Video"),
  pad("dial", "Master", 2, 2, 4, "#ff722f", "Volume2"),
  pad("obs", "OBS Studio", 3, 2, 11, "#55afff", "Video"),
  pad("mic", "Micro", 1, 1, 14, "#52e6a1", "Mic"),
  pad("mute", "Son PC", 1, 1, 15, "#58b9ff", "Volume2"),
  pad("clock", "Horloge", 1, 1, 19, "#eeeeee", "Clock3"),
  pad("stop", "Tout arrêter", 1, 1, 20, "#ff465c", "Square"),
];
const deck = {
  version: 6,
  active: 0,
  page: 0,
  profiles: [
    {
      name: "Studio",
      pages: [
        { name: "Régie", pads },
        { name: "Audio", pads: [] },
      ],
    },
  ],
};
const data = JSON.stringify({
  deck,
  mix: 80,
  output: -1,
  clips: [],
  devices: [],
  settings: {
    configured: true,
    checkUpdates: false,
    virtualMic: false,
    animations: true,
  },
});
writeFileSync(file, data);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pcUrl = "http://127.0.0.1:18759";
const spawnLocal = (path, args, env) =>
  spawn(path, args, { windowsHide: true, env: { ...process.env, ...env } });
const server = spawnLocal(
  "dist/" + version + "/release/PichetDeck.exe",
  ["--headless"],
  { PICHET_DATA: root, PICHET_PORT: "18759" },
);
const browser = await chromium.launch({ channel: "chrome", headless: true });
let fixture;
try {
  const pc = await browser.newPage({ viewport: { width: 1600, height: 900 } }),
    phone = await browser.newPage({ viewport: { width: 932, height: 430 } });
  for (const p of [pc, phone]) {
    p.setDefaultTimeout(7500);
    p.on("pageerror", (err) => console.error(err.message));
    p.on("console", (m) => {
      if (m.type() === "error") console.error(m.text().slice(0, 100));
    });
  }
  await pc.addInitScript(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext("2d");
    let n = 0;
    function draw() {
      const g = ctx.createLinearGradient(0, 0, 1100, 640);
      g.addColorStop(0, "#171a25");
      g.addColorStop(1, "#643321");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1280, 720);
      for (let i = 0; i < 52; i++) {
        ctx.beginPath();
        ctx.strokeStyle = "rgba(255,123,54," + (0.25 + i / 110) + ")";
        ctx.lineWidth = 2;
        for (let x = 0; x <= 1280; x += 8)
          ctx.lineTo(
            x,
            400 +
              i * 3 -
              160 * Math.sin(x / 209 + i / 38 + n / 42) -
              60 * Math.cos(x / 127 - i / 33),
          );
        ctx.stroke();
      }
      ctx.fillStyle = "#fff";
      ctx.font = "bold 80px sans-serif";
      ctx.fillText("STUDIO   /   01", 72, 155);
      ctx.font = "28px monospace";
      ctx.fillText("PICHET DECK     +     SIGNAL TEST", 78, 216);
      n++;
    }
    navigator.mediaDevices.enumerateDevices = async () => [
      { deviceId: "sim", label: "OBS Virtual Camera", kind: "videoinput" },
    ];
    navigator.mediaDevices.getUserMedia = async () => {
      draw();
      setInterval(draw, 33);
      const stream = canvas.captureStream(30);
      Object.defineProperty(stream.getVideoTracks()[0], "label", {
        value: "OBS Virtual Camera",
      });
      return stream;
    };
  });
  await sleep(700);
  await pc.goto(pcUrl);
  await pc.locator(".board").waitFor();
  if (latest) assert.equal(readFileSync(file + ".pre-0.7", "utf8"), data);
  await pc.getByText("Connecter", { exact: true }).click();
  const link = await pc.getByLabel("Lien manuel").inputValue();
  await phone.goto(link);
  await phone.getByText("Demander l’accès").click();
  await pc.getByText("Autoriser", { exact: true }).click();
  await phone.locator(".remote").waitFor();
  await sleep(1000);
  let bytes = 0,
    frames = 0;
  phone.on("websocket", () => {});
  const dev = await phone.context().newCDPSession(phone);
  await dev.send("Network.enable");
  dev.on("Network.webSocketFrameReceived", ({ response: r }) => {
    bytes += Buffer.byteLength(r.payloadData);
    frames++;
  });
  const cpu = () =>
    Number(
      execFileSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-Command",
          "[double](Get-Process -Id " +
            server.pid +
            ").TotalProcessorTime.TotalMilliseconds",
        ],
        { windowsHide: true },
      )
        .toString()
        .trim()
        .replace(",", "."),
    );
  const pre = cpu(),
    begin = performance.now();
  await sleep(8000);
  const post = cpu(),
    elapsed = performance.now() - begin;
  console.log(
    version,
    "idle ms/s",
    ((1000 * (post - pre)) / elapsed).toFixed(2),
    "WS bytes",
    bytes,
    "frames",
    frames,
  );
  const timing = await phone.evaluate(async () => {
    const ping = [];
    for (let i = 0; i < 25; i++) {
      const start = performance.now();
      await fetch("/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: "stop" }),
      });
      ping.push(performance.now() - start);
    }
    ping.sort((a, b) => a - b);
    let now = performance.now();
    for (let i = 0; i < 90; i++) await new Promise(requestAnimationFrame);
    return {
      p50: ping[12],
      p95: ping[23],
      fps: 90000 / (performance.now() - now),
    };
  });
  console.log("stop ms, rAF", timing);
  const measureTouch = async () =>
    phone.evaluate(async () => {
      const hit = document.querySelector("[data-kind=stop] .tile");
      const samples = [],
        handlers = [];
      for (let i = 0; i < 24; i++) {
        const start = performance.now();
        hit.dispatchEvent(
          new PointerEvent("pointerdown", {
            pointerId: 45,
            bubbles: true,
            isPrimary: true,
          }),
        );
        handlers.push(performance.now() - start);
        await new Promise(requestAnimationFrame);
        samples.push(performance.now() - start);
        hit.dispatchEvent(
          new PointerEvent("pointerup", {
            pointerId: 45,
            bubbles: true,
            isPrimary: true,
          }),
        );
      }
      return {
        next: samples.sort((a, b) => a - b)[22],
        handler: handlers.sort((a, b) => a - b)[22],
      };
    });
  console.log("touch p95 cold", await measureTouch());
  await sleep(600);
  console.log("touch p95 repeat", await measureTouch());
  await phone.evaluate(() => window.dispatchEvent(new Event("paired")));
  const online = performance.now();
  await phone.waitForSelector(".shade");
  await phone.waitForSelector(".shade", { state: "hidden" });
  console.log("reconnect ms", performance.now() - online);

  if (latest) {
    fixture = spawnLocal(
      "dotnet",
      ["tests/bin/Release/net10.0-windows10.0.19041.0/Checks.dll"],
      { PICHET_TEST_OBS: "1", PICHET_OBS_FIXTURE: "1" },
    );
    let log = "";
    fixture.stdout.on("data", (b) => (log += b));
    for (let i = 0; i < 120 && !log.includes("FIXTURE "); i++) await sleep(100);
    const port = Number(log.match(/FIXTURE (\d+)/)?.[1]);
    assert(port);
    const status = await pc.evaluate(
      (port) =>
        fetch("/admin/obs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ port, password: "test" }),
        }).then((r) => r.status),
      port,
    );
    assert.equal(status, 200);
    await pc.getByTitle("Paramètres", { exact: true }).click();
    await pc.locator(".obsSetup summary").click();
    await pc.getByText("Partager la caméra OBS").click();
    await pc.getByText("Arrêter le flux direct").waitFor();
    await pc.getByLabel(/Reprendre le partage vidéo/).check();
    await pc.getByTitle("Fermer les paramètres").click();
    await phone.waitForFunction(
      () => document.querySelector(".obsReturn video")?.videoWidth > 0,
      null,
      { timeout: 16000 },
    );
    console.log(
      "WebRTC",
      await phone.evaluate(async () => {
        const v = document.querySelector(".obsReturn video"),
          first = v.getVideoPlaybackQuality().totalVideoFrames,
          start = performance.now();
        await new Promise((r) => setTimeout(r, 6500));
        return [
          v.videoWidth,
          v.videoHeight,
          document.querySelector(".obsReturn b")?.textContent,
          ((v.getVideoPlaybackQuality().totalVideoFrames - first) * 1000) /
            (performance.now() - start),
        ];
      }),
    );
    await pc
      .locator(".library summary")
      .filter({ hasText: "Grille du profil" })
      .click();
    await pc.getByLabel("Largeur").selectOption("6");
    await phone.waitForFunction(
      () =>
        getComputedStyle(
          document.querySelector(".board"),
        ).gridTemplateColumns.split(" ").length === 6,
    );
    await pc.getByLabel("Largeur").selectOption("5");
    await pc
      .locator(".library summary")
      .filter({ hasText: "Grille du profil" })
      .click();
    await pc.locator(".slot[data-kind=mic]").click();
    await pc.locator(".slot[data-kind=mute]").click({ modifiers: ["Control"] });
    assert.equal(await pc.locator(".slot.chosen").count(), 2);
    await pc.keyboard.press("Control+d");
    await phone.waitForFunction(
      () => document.querySelectorAll(".slot").length === 9,
    );
    await pc.keyboard.press("Control+z");
    await phone.waitForFunction(
      () => document.querySelectorAll(".slot").length === 7,
    );
    await pc.locator(".slot[data-kind=obsPreview]").click();
    await pc.getByText("Style et animation", { exact: true }).click();
    await pc
      .locator(".library summary")
      .filter({ hasText: "Médias et chat" })
      .click();
    await pc
      .locator(".library .scrollPane")
      .evaluate((el) => (el.scrollTop = 0));
    await sleep(500);
    await pc.screenshot({ path: tmpdir() + "/studio70.png" });
    await phone.screenshot({ path: tmpdir() + "/remote70.png" });
    console.log("PASS backup, grid, shortcuts and video");
    await pc.getByText("Fond de page", { exact: true }).click();
    await pc.getByLabel("Convertir localement", { exact: false }).check();
    const payload = await pc.evaluate(async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 180;
      const ctx = canvas.getContext("2d");
      const stream = canvas.captureStream(20);
      const rec = new MediaRecorder(stream, {
          mimeType: "video/webm;codecs=vp8",
        }),
        parts = [];
      rec.ondataavailable = (e) => parts.push(e.data);
      const result = new Promise(
        (resolve) => (rec.onstop = () => resolve(new Blob(parts))),
      );
      rec.start();
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = i % 2 ? "red" : "green";
        ctx.fillRect(0, 0, 320, 180);
        await new Promise((r) => setTimeout(r, 50));
      }
      rec.stop();
      const blob = await result;
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    });
    await pc.locator('input[accept*="video/mp4"]').setInputFiles({
      name: "fixture.webm",
      mimeType: "video/webm",
      buffer: Buffer.from(payload),
    });
    await phone.waitForFunction(
      () => document.querySelector("video.pageVideo")?.currentTime > 0.1,
      null,
      { timeout: 10000 },
    );
    console.log("PASS converted background video");
    const result = await phone.evaluate(async () => {
      const video = document.querySelector("video.pageVideo"),
        obs = document.querySelector(".obsReturn video").srcObject;
      const frame = () => new Promise((r) => requestAnimationFrame(r)),
        samples = [];
      const pause = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 16; i++) {
        const board = document.querySelector(".sheet:not([hidden]) .board");
        const point = (x) =>
          new Touch({ identifier: 1, target: board, clientX: x, clientY: 120 });
        board.dispatchEvent(
          new TouchEvent("touchstart", {
            bubbles: true,
            touches: [point(600)],
          }),
        );
        const t = performance.now();
        board.dispatchEvent(
          new TouchEvent("touchmove", {
            bubbles: true,
            touches: [point(150)],
            changedTouches: [point(150)],
          }),
        );
        for (let j = 0; j < 20; j++) {
          await frame();
          if (!board.offsetWidth) break;
        }
        if (board.offsetWidth) throw Error("Swipe threshold");
        samples.push(performance.now() - t);
        board.dispatchEvent(
          new TouchEvent("touchend", {
            bubbles: true,
            changedTouches: [point(150)],
          }),
        );
        await pause(i < 6 ? 45 : 220);
        if (i === 0 && !video.paused)
          throw Error("Inactive background still playing");
      }
      await pause(450);
      samples.sort((a, b) => a - b);
      return {
        p50: samples[7],
        max: samples[15],
        sameBackground:
          video === document.querySelector("video.pageVideo") && !video.paused,
        sameObs: obs === document.querySelector(".obsReturn video").srcObject,
      };
    });
    console.log("Swipe to visible layout (ms)", result);
    assert(result.sameBackground && result.sameObs);
    await pc.getByTitle("Paramètres", { exact: true }).click();
    await pc.getByText("Avancé", { exact: true }).click();
    await pc.getByText(/Mémoire du serveur/).waitFor();
    console.log("PASS diagnostics");
    await pc.getByTitle("Fermer les paramètres").click();
    await pc.locator(".library .handle button").last().click();
    await pc.locator(".library.folded").waitFor();
    await pc.locator(".library .handle button").last().click();
    await pc.locator(".library .handle strong").waitFor();
    await pc.getByPlaceholder("Rechercher").fill("OBS Studio");
    await pc.getByTitle("Favori", { exact: true }).click();
    await pc.getByPlaceholder("Rechercher").fill("");
    await pc.getByText("Favoris", { exact: true }).waitFor();
    await pc.locator(".slot[data-kind=mic]").click();
    await pc.keyboard.press("Control+c");
    await pc.keyboard.press("Control+v");
    await phone.waitForFunction(
      () => document.querySelectorAll(".slot").length === 8,
    );
    await pc.keyboard.press("Control+z");
    await phone.waitForFunction(
      () => document.querySelectorAll(".slot").length === 7,
    );
    await pc.keyboard.press("Control+y");
    await phone.waitForFunction(
      () => document.querySelectorAll(".slot").length === 8,
    );
    console.log("PASS panels, favorites, copy and redo");
    await pc.reload();
    await pc.locator(".board").waitFor();
    await phone.waitForFunction(
      () => document.querySelector(".obsReturn video")?.videoWidth > 0,
      null,
      { timeout: 16000 },
    );
    console.log("PASS automatic OBS video recovery");
    const state = JSON.parse(readFileSync(file, "utf8"));
    await pc.evaluate(
      (id) => fetch("/admin/revoke?id=" + id, { method: "POST" }),
      state.devices[0].id,
    );
    await phone.waitForFunction(() => !document.querySelector(".remote"));
    console.log("PASS revocation");
  }
} finally {
  if (fixture) fixture.kill();
  server.kill();
  await browser.close();
}
