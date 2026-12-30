import { chromium } from "../src/web/node_modules/playwright/index.mjs";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const dir = mkdtempSync(tmpdir() + "/pd-");
const file = fileURLToPath(
  new URL(
    process.env.PICHET_BINARY || "../release/PichetDeck.exe",
    import.meta.url,
  ),
);
const url = "http://127.0.0.1:18750";
const start = () =>
  spawn(file, ["--headless"], {
    windowsHide: true,
    env: { ...process.env, PICHET_PORT: "18750", PICHET_DATA: dir },
  });
let proc = start();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let browser;
try {
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const pc = await browser.newPage(),
    mobile = await browser.newPage({ hasTouch: true });
  for (const p of [pc, mobile]) {
    p.setDefaultTimeout(5000);
    p.on("pageerror", (err) => console.error(err.message));
    p.on("console", (msg) => {
      if (
        msg.type() === "error" &&
        !msg.text().includes("Failed to load resource")
      )
        console.log(msg.text().slice(0, 200));
    });
  }
  await sleep(600);
  const info = await (await fetch(url + "/admin/info")).json();
  const lan = info.urls[0];
  console.log(lan, info.outputs.length);
  await pc.goto(url);
  await pc.getByText("Connecter", { exact: true }).waitFor();
  await sleep(400);
  const config = () => JSON.parse(readFileSync(dir + "/deck.json"));
  const initial = config().deck;
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
  ]) {
    await pc.setViewportSize({ width, height });
    await pc.screenshot({ path: tmpdir() + "/deck" + width + ".png" });
    assert(await pc.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  await pc.getByText("Connecter", { exact: true }).click();
  const link = await pc.getByLabel("Lien manuel").inputValue();
  assert(link.startsWith(lan + "/#"));
  assert.equal((await fetch(lan + "/admin/info")).status, 403);
  await mobile.goto(link);
  async function post(p, path, data) {
    return p.evaluate(
      async ([path, data]) =>
        (
          await fetch(path, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          })
        ).status,
      [path, data],
    );
  }
  const cmd = { id: initial.profiles[0].pages[0].pads.at(-1).id };
  assert.equal(await post(mobile, "/run", cmd), 403);
  await mobile.getByText("Demander l’accès").click();
  await pc.getByText("Autoriser", { exact: true }).click();
  await mobile.locator(".remote").waitFor();
  assert.equal(await post(mobile, "/run", cmd), 200);
  assert.equal(await post(mobile, "/run", { id: "unknown" }), 400);
  assert.equal(
    await post(mobile, "/pair", { code: link.split("#")[1], name: "Replay" }),
    400,
  );
  assert.equal(await post(pc, "/admin/save", { ...initial, active: 99 }), 400);
  for (const [width, height] of [
    [360, 800],
    [390, 844],
    [430, 932],
    [800, 360],
    [844, 390],
    [932, 430],
  ]) {
    await mobile.setViewportSize({ width, height });
    await mobile.screenshot({ path: tmpdir() + "/deck" + width + ".png" });
    console.log(
      width,
      await mobile.evaluate(() => [
        document.body.scrollWidth,
        document.querySelector(".grid").scrollHeight -
          document.querySelector(".grid").clientHeight,
      ]),
    );
    assert(
      await mobile.evaluate(() => document.body.scrollWidth <= innerWidth),
    );
  }

  const chosen = pc.locator(".chosen");
  async function drag(locator, dx, dy) {
    const box = await locator.boundingBox();
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await pc.mouse.move(x, y);
    await pc.mouse.down();
    await pc.mouse.move(x + dx, y + dy, { steps: 6 });
    await pc.mouse.up();
    await sleep(220);
  }
  const player = () => config().deck.profiles[0].pages[0].pads[0];
  await drag(chosen.locator(".se"), -55, -38);
  assert(player().wide.w < 50 && player().wide.h < 66);
  for (const [corner, x, y] of [
    ["nw", 7, 7],
    ["ne", -5, 6],
    ["sw", 6, -5],
  ]) {
    const prev = player().wide;
    await drag(chosen.locator("." + corner), x, y);
    assert(player().wide.w < prev.w && player().wide.h < prev.h);
  }
  const beforeMove = player().wide;
  await drag(chosen, 18, 14);
  assert(player().wide.x > beforeMove.x && player().wide.y > beforeMove.y);
  const wide = player().wide;
  await pc.getByTitle("Orientation", { exact: true }).click();
  await drag(chosen.locator(".se"), -23, -16);
  assert.deepEqual(player().wide, wide);
  assert(player().tall.w < 100);
  await pc.getByTitle("Orientation", { exact: true }).click();
  await pc.getByTitle("Annuler").click();
  await sleep(200);
  assert(!player().tall);
  await pc.getByTitle("Rétablir").click();
  await sleep(200);
  assert(player().tall);
  const panel = pc.locator("aside").last();
  await panel.getByLabel("Animation tactile").selectOption("wave");
  await panel.getByLabel("Fond", { exact: true }).fill("#40253a");
  await panel.getByLabel("Texte", { exact: true }).fill("#ffdede");
  await mobile.locator(".tile[data-motion=wave]").waitFor();
  await sleep(350);
  assert.equal(player().paint.background, "#40253a");
  const png = await pc.locator(".logo").screenshot();
  await panel
    .locator("input[accept*=png]")
    .setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: png });
  await mobile.waitForFunction(() =>
    document.querySelector(".tile").style.background.includes("/art/"),
  );
  const id = player().paint.image;
  assert.equal((await fetch(lan + "/art/" + id)).status, 403);
  assert.equal(
    await mobile.evaluate(async (id) => (await fetch("/art/" + id)).status, id),
    200,
  );
  await pc.getByTitle("Retirer l’image").click();
  await sleep(250);

  await panel.getByLabel("Animation tactile").selectOption("glow");
  await pc
    .locator("aside")
    .first()
    .getByLabel("Fond", { exact: true })
    .fill("#403242");
  await pc.getByLabel("Widget à modifier").selectOption({ index: 2 });
  await panel.getByLabel("Fond", { exact: true }).fill("#14342e");
  await panel.getByLabel("Animation tactile").selectOption("bounce");
  await sleep(500);
  await mobile.locator(".tile[data-motion=bounce]").waitFor();
  await mobile.screenshot({ path: tmpdir() + "/deckstyles.png" });
  console.log("PASS layout + styles");
  const input = pc.locator('input[accept*="wav"]');
  await input.setInputFiles({
    name: "invalid.wav",
    mimeType: "audio/wav",
    buffer: Buffer.from("bad"),
  });
  await pc.locator(".toast").waitFor();
  let buf = Buffer.alloc(44144);
  buf.write("RIFF");
  buf.writeUInt32LE(buf.length - 8, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(22050, 24);
  buf.writeUInt32LE(44100, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(buf.length - 44, 40);
  for (let i = 0; i < 22050; i++)
    buf.writeInt16LE(
      Math.round(180 * Math.sin(i / 8) * Math.exp(-i / 1300)),
      44 + i * 2,
    );
  await input.setInputFiles({
    name: "Test pad.wav",
    mimeType: "audio/wav",
    buffer: buf,
  });
  const response = mobile.waitForResponse((r) => r.url().endsWith("/run"));
  await mobile.getByText("Test pad").click();
  const res = await response;
  await res.finished();
  console.log("HTTP pad, ms", res.request().timing().responseEnd);
  await mobile.locator(".playing").waitFor();
  console.log("Audio OK");
  await mobile.getByText("Tout arrêter").click();
  await mobile.locator(".playing").waitFor({ state: "hidden" });
  const master = mobile.locator(".dial input");
  const mic = mobile.locator(".key").filter({ hasText: "Micro" });
  const original = Number(await master.inputValue());
  const label = await mic.innerText();
  const dial = initial.profiles[0].pages[0].pads[1].id;
  if (process.env.PICHET_TEST_LEVELS === "1") {
    try {
      const value = original > 2 ? original - 2 : original + 2;
      assert.equal(await post(mobile, "/run", { id: dial, value }), 200);
      await sleep(650);
      assert.equal(Number(await master.inputValue()), value);
    } finally {
      await post(mobile, "/run", { id: dial, value: original });
    }
    if (label.includes("ACTIF")) {
      try {
        await mic.click();
        await mic.getByText("Coupé").waitFor();
      } finally {
        if ((await mic.innerText()).includes("COUPÉ")) await mic.click();
      }
      await mic.getByText("Actif").waitFor();
    }
    await sleep(550);
    assert.equal(Number(await master.inputValue()), original);
    console.log(
      "Volume restored",
      original,
      "Microphone",
      await mic.innerText(),
    );
  }
  assert.equal(await post(mobile, "/run", { id: dial, value: 120 }), 400);

  const before = config();
  await mobile.getByText("Soundboard", { exact: true }).click();
  assert.equal(
    await post(mobile, "/run", { id: initial.profiles[0].pages[1].pads[2].id }),
    200,
  );
  proc.kill();
  await sleep(550);
  proc = start();
  await sleep(1800);
  await mobile.getByText("Accueil", { exact: true }).click();
  await mobile.getByText("Test pad").waitFor();
  await sleep(2200);
  assert.deepEqual(config(), before);
  assert.equal(await post(mobile, "/run", cmd), 200);
  await pc.reload();
  await pc.getByText("Connecter", { exact: true }).click();
  pc.once("dialog", (d) => d.accept());
  await pc.getByText("Révoquer").click();
  await mobile.getByText("Scannez le QR code du PC").waitFor();
  assert.equal(await post(mobile, "/run", cmd), 403);
  console.log("PASS");
} finally {
  await browser?.close();
  proc.kill();
  if (existsSync(dir + "/error.log"))
    console.log(readFileSync(dir + "/error.log", "utf8").slice(0, 600));
}
