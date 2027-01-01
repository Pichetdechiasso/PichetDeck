import { widgets } from "./widgets.mjs";
import { chromium } from "../src/web/node_modules/playwright/index.mjs";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const dir = mkdtempSync(tmpdir() + "/pd-");
const file = fileURLToPath(
  new URL(
    process.env.PICHET_BINARY || "../dist/0.8.0/release/PichetDeck.exe",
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
    p.setDefaultTimeout(9000);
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
  let installs = 0;
  await pc.route("**/admin/update?*", async (r) => {
    installs++;
    await r.fulfill({ status: 409 });
  });
  await pc.route("**/admin/version", (r) =>
    r.fulfill({
      json: {
        current: "0.8.0",
        latest: "0.8.1",
        notes: "Notes de test · audio",
        digest: "sha256:test",
        available: true,
      },
    }),
  );
  await pc.goto(url);
  await pc.getByText("Connecter", { exact: true }).waitFor();
  await pc.getByText("Notes de test · audio").waitFor();
  assert.equal(installs, 0);
  await pc.getByText("Plus tard", { exact: true }).click();
  await pc.getByText("Bienvenue sur PICHET DECK").waitFor();
  await pc.getByText("Tester le son").click();
  await pc.getByText("Oui, entendu").waitFor();
  await pc.screenshot({ path: tmpdir() + "/decksetup.png" });
  await pc.getByRole("button", { name: "Audio", exact: true }).click();
  await pc.getByLabel("Sortie de la soundboard").waitFor();
  await pc
    .getByRole("button", { name: "Micro virtuel", exact: true })
    .last()
    .click();
  assert(
    await pc.getByLabel("Activer le micro virtuel automatiquement").isChecked(),
  );
  await pc.getByRole("button", { name: "Vérifications" }).click();
  await pc.getByText("Terminer la configuration").click();
  await pc.getByTitle("Paramètres", { exact: true }).click();
  await pc.getByRole("button", { name: "Mises à jour", exact: true }).click();
  await pc.getByText("Vérifier la version").click();
  await pc.getByText("Notes de test · audio").waitFor();
  assert.equal(installs, 0);
  await pc.getByText("Installer la mise à jour", { exact: true }).click();
  await pc.getByText(/Installation interrompue/).waitFor();
  assert.equal(installs, 1);
  await pc.unroute("**/admin/version");
  await pc.getByTitle("Fermer les paramètres").click();
  await sleep(400);
  console.log("PASS setup + startup and manual release confirmation");
  const config = () => JSON.parse(readFileSync(dir + "/deck.json"));
  assert.deepEqual(config().deck.profiles[4].pages[0].pads.map(p=>p.kind),["player","dial","clock","discord","mic","mute","nav","nav","stop"]);
  assert.equal(config().deck.active,4);
  console.log("PASS Studio default");
  await pc.screenshot({ path: tmpdir() + "/deckstudio.png" });
  await pc.getByLabel("Profil", { exact: true }).selectOption("0");
  await sleep(350);
  const initial = config().deck;
  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
  ]) {
    await pc.setViewportSize({ width, height });
    await pc.screenshot({ path: tmpdir() + "/deck" + width + ".png" });
    assert(await pc.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  if (process.env.PICHET_TEST_GITHUB === "1") {
    await pc.getByTitle("Paramètres", { exact: true }).click();
    await pc.getByRole("button", { name: "Mises à jour", exact: true }).click();
    await pc.getByText("Vérifier la version").click();
    await pc
      .locator(".update [role=status]")
      .filter({ hasText: /À jour|disponible/ })
      .waitFor({ timeout: 15000 });
    console.log(
      "PASS GitHub",
      await pc.locator(".update [role=status]").innerText(),
    );
    await pc.getByTitle("Fermer les paramètres").click();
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
  await mobile.getByText("Changer de page",{exact:true}).waitFor();
  const swipe=async (from,to)=>mobile.evaluate(([from,to])=>{
    const board=document.querySelector(".sheet:not([hidden]) .board");
    const point=x=>new Touch({identifier:1,target:board,clientX:x,clientY:100});
    board.dispatchEvent(new TouchEvent("touchstart",{bubbles:true,touches:[point(from)]}));
    board.dispatchEvent(new TouchEvent("touchend",{bubbles:true,changedTouches:[point(to)]}));
  },[from,to]);
  await swipe(600,60);
  await mobile.locator('[data-page="Soundboard"]').waitFor();
  await mobile.locator('.swipeTip').waitFor({state:'hidden'});
  await swipe(60,600);
  await mobile.locator('[data-page="Accueil"]').waitFor();
  await sleep(350);
  await mobile.getByLabel("Options d’affichage").click();
  await mobile.getByLabel("Revoir le tutoriel").click();
  await mobile.screenshot({path: tmpdir()+"/deckgesture.png"});
  await mobile.getByLabel("Fermer le tutoriel").click();
  console.log("PASS swipe tutorial, navigation and replay");
  console.log("Fullscreen after QR",await mobile.evaluate(()=>!!document.fullscreenElement));
  await mobile.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen()});
  const zoomTest=await mobile.evaluate(()=>{
    const input=document.querySelector('.remote input[type=range]:enabled');
    if(!input)return false;
    const bubble=document.querySelector('.zoomDeck');
    function send(type,y){input.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerId:321,clientX:160,clientY:y}))}
    send('pointerdown',30);
    const below=!bubble.hidden && bubble.getBoundingClientRect().top>30 && !!document.querySelector('.rippleDeck.pressed');
    send('pointermove',240);
    const above=bubble.getBoundingClientRect().bottom<240 && bubble.value===(input.getAttribute("aria-valuetext")||input.value+" %");
    send('pointerup',240);
    return below && above && bubble.hidden;
  });
  assert.equal(zoomTest,true);
  console.log("PASS zoom + wave");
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
    assert.equal(
      await mobile
        .locator(".board:visible")
        .evaluate(
          (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
        ),
      5,
    );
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
      await mobile.evaluate(() => {const grid=document.querySelector(".grid");return document.body.scrollWidth <= innerWidth && grid.scrollHeight<=grid.clientHeight+1}),
    );
  }

  const chosen = pc.locator(".chosen");
  const player = () =>
    config().deck.profiles[0].pages[0].pads.find((p) => p.kind === "player");
  await pc.getByLabel("Colonnes").selectOption("5");
  await pc.getByLabel("Lignes").selectOption("4");
  await mobile.waitForFunction(() => {
    const grid = document.querySelector(".sheet:not([hidden]) .board"),
      el = document.querySelector('[data-kind="player"]');
    return (
      el.clientWidth > grid.clientWidth - 16 &&
      el.clientHeight > grid.clientHeight - 16
    );
  });
  assert.equal(
    await mobile
      .locator(".board:visible")
      .evaluate(
        (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
      ),
    5,
  );
  await pc.getByLabel("Colonnes").selectOption("1");
  await pc.getByLabel("Lignes").selectOption("1");
  await sleep(350);
  await mobile.waitForFunction(() => {
    const el = document.querySelector('[data-kind="player"]');
    return el && el.clientHeight < 150 && el.clientWidth < 260;
  });
  if (await mobile.locator(".artwork").count()) {
    await mobile.locator(".artwork").waitFor();
    assert(
      await mobile
        .locator(".artwork")
        .evaluate((a) => a.naturalWidth > 0 && a.clientWidth > 18),
    );
    await mobile.screenshot({ path: tmpdir() + "/deckmini.png" });
  }
  assert.equal(player().width, 1);
  assert.equal(player().height, 1);
  const sourceBox=await chosen.boundingBox();
  await pc.mouse.move(sourceBox.x+15,sourceBox.y+15);
  await pc.mouse.down();
  await pc.mouse.move(sourceBox.x+40,sourceBox.y+25,{steps:5});
  const drop=await pc.locator(".dropGrid>div").last().boundingBox({timeout:3000});
  await pc.mouse.move(drop.x+15,drop.y+15,{steps:12});
  await pc.mouse.up();
  await sleep(650);
  assert.equal(player().cell,20);
  console.log("PASS free placement");

  assert.ok(player().cell>0);
  await pc.getByTitle("Annuler").click();
  await sleep(250);
  assert.ok(!player().cell);
  await pc.getByTitle("Rétablir").click();
  await sleep(250);
  assert.ok(player().cell>0);
  await pc.getByTitle("Annuler").click();
  await sleep(300);
  await pc.getByTitle("Orientation", { exact: true }).click();
  await pc.getByTitle("Orientation", { exact: true }).click();
  const panel = pc.locator("aside").last();
  const placement=panel.getByText("Placement et actions",{exact:true});
  await placement.click();
  const cells=panel.getByRole("group",{name:"Grille de placement"});
  assert.equal(await cells.getByRole("button").count(),20);
  await cells.getByRole("button",{name:"17",exact:true}).click();
  await mobile.waitForFunction(()=>getComputedStyle(document.querySelector('[data-kind="player"]')).gridRowStart==="4");
  assert.equal(player().cell,17);
  await panel.getByLabel("Case de départ").selectOption("0");
  await placement.click();
  console.log("PASS inspector grid + phone sync");
  await panel.getByText("Style et animation").click();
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
    getComputedStyle(document.querySelector(".tile"),"::before").backgroundImage.includes("/art/"),
  );
  const id = player().paint.image;
  assert.equal((await fetch(lan + "/art/" + id)).status, 403);
  assert.equal(
    await mobile.evaluate(async (id) => (await fetch("/art/" + id)).status, id),
    200,
  );
  await pc.getByTitle("Retirer le fond").click();
  await sleep(250);

  await panel.getByLabel("Animation tactile").selectOption("glow");
  await pc.locator("summary").filter({ hasText: "Fond de page" }).click();
  await pc
    .locator("aside")
    .first()
    .getByLabel("Fond", { exact: true })
    .fill("#403242");
  await pc.getByLabel("Widget à modifier").selectOption({ index: 2 });
  await panel.getByText("Icône", { exact: true }).click();
  for (const [name, buffer] of [
    ["icon.png", png],
    [
      "icon.gif",
      Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64"),
    ],
  ]) {
    await panel
      .locator("input[accept*=gif]")
      .setInputFiles({ name, buffer, mimeType: "image/" + name.split(".")[1] });
    await mobile.waitForFunction(
      (width) => document.querySelector(".customIcon")?.naturalWidth === width,
      name.endsWith("gif") ? 1 : documentWidth(png),
    );
    const src = await mobile.locator(".customIcon").getAttribute("src");
    assert.equal((await fetch(lan + src)).status, 403);
  }
  function documentWidth(buf) {
    return buf.readUInt32BE(16);
  }
  await panel.getByText("Retirer", { exact: true }).click();
  await mobile.locator(".customIcon").waitFor({ state: "detached" });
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
  await mobile.getByText("Test pad", { exact: true }).click();
  const res = await response;
  await res.finished();
  console.log("HTTP pad, ms", res.request().timing().responseEnd);
  await mobile.locator(".playing").waitFor();
  console.log("Audio OK");
  await mobile.getByRole("button",{name:"Tout arrêter"}).click();
  await mobile.locator(".playing").waitFor({ state: "hidden" });

  await pc.getByRole("button", { name: "Sons (1)", exact: true }).click();
  await pc.getByTitle("Découper Test pad").click();
  const end = pc.getByLabel("Fin", { exact: true });
  await end.fill("0.565");
  await end.blur();
  await pc.getByLabel("Début", { exact: true }).fill("0.100");
  await pc.getByLabel("Début", { exact: true }).blur();
  await sleep(220);
  await pc.locator(".trim").screenshot({ path: tmpdir() + "/deckcut.png" });
  await pc.getByText("Créer le pad", { exact: true }).click();
  await mobile.getByText("Test pad · extrait").waitFor();
  const clips = config().clips;
  assert.equal(clips.length, 2);
  const bytes = readFileSync(dir + "/" + clips[1].id + ".wav");
  assert(
    Math.abs((bytes.length - 44) / bytes.readUInt32LE(28) - 0.465) < 0.002,
  );
  assert.equal(
    await post(mobile, "/admin/route", {
      destination: "",
      mic: "",
      local: false,
    }),
    403,
  );
  assert.equal(await post(mobile, "/admin/monitor", {}), 403);
  assert.equal(await post(mobile, "/admin/window", {}), 403);
  assert.equal((await fetch(lan + "/frame/x")).status, 403);
  assert.equal(await post(mobile, "/admin/update?version=99.0.0", {}), 403);
  assert.equal(
    await post(mobile, "/admin/preferences", { virtualMic: false }),
    403,
  );
  console.log("PASS trim", clips.length);
  await pc.getByLabel("Profil", { exact: true }).selectOption("4");
  await mobile.locator('[data-page="Cockpit"]').waitFor();
  await sleep(700);
  await mobile.screenshot({ path: tmpdir() + "/deckcockpit.png" });
  await mobile.locator(".key:visible").filter({ hasText: "Mixeur" }).click();
  await mobile.locator(".fader").first().waitFor();
  await mobile.screenshot({ path: tmpdir() + "/deckmixer.png" });
  await pc.locator(".item").filter({hasText:"Mixeur"}).first().click();
  await pc.locator('.slot[data-kind="apps"]').click();
  await pc.getByLabel("Sens du mixeur").selectOption("v");
  await mobile.locator(".upright .fader").first().waitFor();
  await mobile.screenshot({path: tmpdir()+"/deckvertical.png"});
  if(process.env.PICHET_TEST_DRIVER==="1"){
    const fader=mobile.getByLabel("Retour sons",{exact:true});
    await fader.fill("43");
    await sleep(600);
    assert.equal(config().settings.padReturn,43);
    await mobile.getByLabel("Muet Retour sons").click();
    await sleep(450);
    assert.equal(config().settings.padMuted,true);
    console.log("PASS independent pad return");
  }
  await pc.getByLabel("Sens du mixeur").selectOption("h");
  console.log("PASS orientation");
  const apps = config().deck.profiles[4].pages[1].pads[0];
  assert.equal(
    await post(mobile, "/run", {
      id: apps.id,
      target: "bad",
      op: "level",
      value: 55,
    }),
    400,
  );

  const deckFader = mobile.getByLabel("PichetDeck", { exact: true });
  if (await deckFader.count()) {
    const level = await deckFader.inputValue();
    try {
      await deckFader.fill(level === "86" ? "87" : "86");
      await sleep(1800);
      assert.notEqual(await deckFader.inputValue(), level);
    } finally {
      await deckFader.fill(level);
      await sleep(1150);
      await mobile.waitForFunction(
        (v) =>
          document.querySelector('input[aria-label="PichetDeck"]')?.value === v,
        level,
      );
    }
    assert.equal(await deckFader.inputValue(), level);
    console.log("PASS application volume restored");
  }
  console.log("PASS apps", await mobile.locator(".fader").count());
  await pc.getByRole("button", { name: /^(Micro virtuel|Mix actif)$/ }).click();
  await pc.locator(".routing").waitFor();
  if (process.env.PICHET_TEST_DRIVER === "1") await pc.getByText(/Mix actif · Dans Discord/).waitFor();
  await pc
    .locator(".routing")
    .screenshot({ path: tmpdir() + "/deckdriver.png" });
  assert.equal(
    await post(pc, "/admin/route", {
      destination: "missing",
      mic: "",
      local: false,
    }),
    400,
  );

  await pc.locator(".routing .close").click();
  await pc.getByLabel("Profil", { exact: true }).selectOption("0");
  await mobile.locator('[data-page="Accueil"]').waitFor();
  await sleep(350);
  const master = mobile.locator(".dial input:visible");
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

  await pc.getByLabel("Profil", { exact: true }).selectOption("3");
  await pc.getByText("Widgets", { exact: true }).click();
  await pc.locator("summary").filter({ hasText: "PC et réseau" }).click();
  await pc.locator("button.item").filter({ hasText: "Performances" }).click();
  await mobile.locator(".metrics").waitFor();
  await mobile.waitForFunction(() =>
    document.querySelector(".metrics")?.textContent.includes("%"),
  );
  await pc.getByLabel("Temp. GPU").uncheck();
  await mobile.waitForFunction(
    () => document.querySelectorAll(".metrics b").length === 3,
  );
  assert.equal(await mobile.locator(".metrics b").count(), 3);

  await pc.locator("button.item").filter({ hasText: "Fenêtre" }).click();
  await mobile.getByText("Partage arrêté").waitFor();
  await widgets(pc, mobile, post);
  await pc.getByLabel("Profil", { exact: true }).selectOption("0");
  await mobile.locator('[data-page="Accueil"]').waitFor();
  await sleep(500);
  const before = config();
  await mobile.evaluate(() => {
    const board = document.querySelector(".sheet:not([hidden]) .board");
    for (const [type, clientX] of [
      ["touchstart", 600],
      ["touchend", 130],
    ]) {
      const t = new Touch({
        identifier: 1,
        target: board,
        clientX,
        clientY: 120,
      });
      board.dispatchEvent(
        new TouchEvent(type, {
          bubbles: true,
          touches: type === "touchstart" ? [t] : [],
          changedTouches: [t],
        }),
      );
    }
  });
  await mobile.locator('[data-page="Soundboard"]').waitFor();
  assert.equal(
    await post(mobile, "/run", { id: initial.profiles[0].pages[1].pads[2].id }),
    200,
  );
  proc.kill();
  await sleep(550);
  proc = start();
  await sleep(1800);
  await mobile.keyboard.press("ArrowLeft");
  await mobile.locator('[data-page="Accueil"]').waitFor();
  await mobile.getByText("Test pad", { exact: true }).waitFor();
  assert.equal(config().settings.configured, true);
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
