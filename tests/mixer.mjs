import { chromium } from "../src/web/node_modules/playwright/index.mjs";
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

import assert from "node:assert/strict";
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
  pad("obsMixer", "Mixeur OBS", 3, 3, 1, "#ffaa45", "SlidersHorizontal"),
  pad("obs", "OBS Studio", 3, 1, 16, "#ffaa45", "Video"),
  {
    ...pad("twitch", "Chat Twitch", 2, 4, 4, "#ffaa45", "MessagesSquare"),
    source: "twitch",
  },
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
const launch = () =>
  spawnLocal(
    process.env.PICHET_MIX_BINARY ||
      "src/bin/Release/net10.0-windows10.0.19041.0/PichetDeck.exe",
    ["--headless"],
    { PICHET_DATA: root, PICHET_PORT: "18759" },
  );
let server = launch();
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
  await sleep(700);
  await pc.goto(pcUrl);
  await pc.locator(".board").waitFor();
  await pc.getByText("Connecter", { exact: true }).click();
  const link = await pc.getByLabel("Lien manuel").inputValue();
  await phone.goto(link);
  await phone.getByText("Demander l’accès").click();
  await pc.getByText("Autoriser", { exact: true }).click();
  await phone.locator(".remote").waitFor();
  await sleep(1000);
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

  await phone.setViewportSize({ width: 844, height: 335 });
  if (!process.env.PICHET_LIVE_TWITCH)
    await phone.routeWebSocket("wss://irc-ws.chat.twitch.tv/**", (ws) =>
      ws.onMessage((m) => {
        if (m === "JOIN #twitch")
          ws.send(
            "@display-name=Test;id=a :test!test@tmi.twitch.tv PRIVMSG #twitch :Bonjour le chat",
          );
      }),
    );
  await phone.locator(".portal button").click();
  if (!process.env.PICHET_LIVE_TWITCH)
    await phone
      .locator(".chatDark [role=log]")
      .getByText(/Bonjour le chat/)
      .waitFor();
  await phone.locator('.obsStrip .signal[title="-6 dBFS"]').waitFor();
  const slider = phone.getByLabel("Volume OBS Micro");
  await slider.press("ArrowLeft");
  await phone.locator(".obsStrip strong").getByText("-4 dB").waitFor();
  await phone.getByLabel("Couper Micro").click();
  await phone.getByLabel("Réactiver Micro").waitFor();
  await phone
    .locator(".chatDark [role=status]")
    .getByText(/attente|Connecté/)
    .waitFor();
  assert.equal(await phone.locator("iframe").count(), 0);
  await phone.screenshot({ path: tmpdir() + "/pichet-mix.png" });
  await pc.locator(".slot[data-kind=obsMixer]").click();
  await pc.getByText("Style et animation", { exact: true }).click();
  await pc.getByText("Sources et ordre", { exact: true }).click();
  await pc.getByLabel("Nom de Micro", { exact: true }).fill("Voix");
  await phone.getByLabel("Volume OBS Voix").waitFor();
  await pc.locator(".channels").getByTitle("Épingler").click();
  await pc.locator(".channels").getByTitle("Masquer").click();
  await phone.getByLabel("Volume OBS Voix").waitFor({ state: "detached" });
  await pc.locator(".channels").getByTitle("Masquer").click();
  await phone.getByLabel("Volume OBS Voix").waitFor();
  await pc.getByText("Style global du deck", { exact: true }).click();
  await pc.getByLabel(/Espacement ·/).fill("12");
  await phone.waitForFunction(
    () => getComputedStyle(document.querySelector(".board")).gap === "12px",
  );
  for (const [width, height] of [
    [800, 360],
    [932, 430],
    [390, 844],
  ]) {
    await phone.setViewportSize({ width, height });
    await sleep(220);
    assert(
      await phone
        .locator(".obsStrip")
        .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    );
    assert(
      await phone
        .locator(".obsPanel")
        .evaluate((e) => e.scrollHeight <= e.clientHeight + 1),
    );
  }
  await pc.close();
  await phone.close();
  const stopped = new Promise((done) => server.once("exit", done));
  server.kill();
  await stopped;
  server = launch();
  await sleep(900);
  const reopened = await browser.newPage();
  await reopened.goto(pcUrl);
  await reopened
    .locator('.obsStrip .signal[title="-6 dBFS"]')
    .waitFor({ timeout: 10000 });
  await reopened.getByLabel("Volume OBS Voix").waitFor();
  console.log("PASS Twitch + OBS mixer + automatic OBS login after restart");
} finally {
  fixture?.kill();
  server.kill();
  await browser.close();
}
