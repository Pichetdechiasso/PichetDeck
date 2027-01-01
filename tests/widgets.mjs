import assert from "node:assert/strict";
export async function widgets(pc, mobile, post) {
  const add = async (label, kind) => {
    await pc.getByPlaceholder("Rechercher").fill(label);
    await pc
      .locator("button.item[draggable=true]")
      .filter({ hasText: label })
      .click();
    await mobile.locator('[data-kind="' + kind + '"]').waitFor();
  };
  const source = async (label, value) => {
    await pc.getByLabel(label, { exact: true }).fill(value);
    await pc.getByText("Appliquer", { exact: true }).click();
  };
  await add("Courbes de performance", "chart");
  await mobile.locator(".scope svg").waitFor();
  await add("Chronomètre", "chrono");
  await mobile.getByLabel("Démarrer chrono").click();
  await pc.getByLabel("Pause chrono").waitFor();
  await mobile.getByLabel("Pause chrono").click();
  await mobile.getByLabel("Démarrer chrono").waitFor();
  assert.notEqual(
    await mobile.locator(".elapsed strong").textContent(),
    "00:00.00",
  );
  await mobile.getByLabel("Remise à zéro").click();
  await mobile.waitForFunction(
    () => document.querySelector(".elapsed strong").textContent === "00:00.00",
  );
  await add("Calendrier", "calendar");
  const today = await mobile.locator(".today").textContent();
  await mobile.getByLabel("Mois suivant").click();
  assert.equal(await mobile.locator(".today").count(), 0);
  await mobile.getByLabel("Mois précédent").click();
  assert.equal(await mobile.locator(".today").textContent(), today);
  await add("Ping réseau", "ping");
  await mobile.waitForFunction(() =>
    document.querySelector(".latency strong").textContent.includes("ms"),
  );
  await add("Notifications Windows", "notifications");
  assert.equal(
    await post(mobile, "/admin/notifications?enabled=true", {}),
    403,
  );
  await mobile.getByText("Partage désactivé sur le PC").waitFor();
  await add("Lanceur d’applications", "launcher");
  const id = await mobile
    .locator('[data-kind="launcher"]')
    .getAttribute("data-id");
  assert.equal(
    await post(mobile, "/run", { id, target: "untrusted.exe" }),
    400,
  );
  assert.equal(
    await post(mobile, "/admin/launcher?id=" + id + "&clear=false", {}),
    403,
  );
  for (const [label, kind, field, v, match] of [
    [
      "YouTube",
      "youtube",
      "Lien YouTube ou ID",
      "https://youtu.be/0123456789A",
      "youtube-nocookie.com/embed/0123456789A",
    ],
    [
      "Chat Twitch",
      "twitch",
      "Chaîne Twitch",
      "pichet_test",
      "pichet_test/chat?darkpopout",
    ],
    [
      "Page web",
      "web",
      "Adresse HTTPS",
      "https://example.org/",
      "https://example.org/",
    ],
  ]) {
    await add(label, kind);
    await source(field, v);
    const portal = mobile.locator('[data-kind="' + kind + '"] .portal');
    await mobile.route("https://**/*", (route) =>
      route.fulfill({ contentType: "text/html", body: "<p>test</p>" }),
    );
    if (kind === "twitch") {
      await mobile.routeWebSocket("wss://irc-ws.chat.twitch.tv/**", (ws) =>
        ws.onMessage((m) => {
          if (m === "JOIN #pichet_test")
            ws.send(
              "@display-name=Test;id=a :test!test@tmi.twitch.tv PRIVMSG #pichet_test :Bonjour",
            );
        }),
      );
    }
    await portal.locator("button").click();
    if (kind === "twitch") {
      await portal.getByText("Bonjour", { exact: false }).waitFor();
      assert.equal(await portal.locator("iframe").count(), 0);
      assert((await portal.locator("a").getAttribute("href")).includes(match));
    } else {
      await portal.locator("iframe").waitFor();
      assert(
        (await portal.locator("iframe").getAttribute("src")).includes(match),
      );
    }
    await mobile.unroute("https://**/*");
  }
  for (const page of [pc, mobile]) {
    await page.route("https://geocoding-api.open-meteo.com/**", (route) =>
      route.fulfill({
        json: {
          results: [
            { name: "Paris", country_code: "FR", latitude: 48, longitude: 2 },
          ],
        },
      }),
    );
    await page.route("https://api.open-meteo.com/**", (route) =>
      route.fulfill({
        json: { current: { temperature_2m: 14, weather_code: 2 } },
      }),
    );
  }
  await add("Météo", "weather");
  await source("Ville", "Paris");
  await mobile.getByText("14 °C").waitFor();
  console.log("PASS 10 widgets, external requests mocked");
}
