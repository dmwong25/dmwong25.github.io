import assert from "node:assert/strict";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createPreviewServer } from "../server.mjs";

async function checkReel(page, returnToStart) {
  await page.goto("/archive.html");
  const choices = page.locator("[data-feature]");
  assert.equal(await choices.count(), 8);
  for (const button of await choices.all()) {
    await button.scrollIntoViewIfNeeded();
    const bounds = await button.boundingBox();
    assert.ok(bounds.width >= 44 && bounds.height >= 44, "Each thumbnail is a full touch target");
    const id = await button.getAttribute("data-feature");
    if (page.viewportSize().width <= 390) await button.tap();
    else await button.click();
    await page.waitForFunction(id =>
      document.querySelector("[data-feature-open]").href.endsWith(id + ".webp"), id);
    assert.equal(await button.getAttribute("aria-pressed"), "true");
  }

  await page.goto("/");
  const active = page.locator("[data-caption]");
  const start = await active.getAttribute("href");
  await active.focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(href =>
    document.querySelector("[data-caption]").getAttribute("href") !== href, start);
  if (returnToStart) {
    await page.keyboard.press("ArrowLeft");
    await page.waitForFunction(href =>
      document.querySelector("[data-caption]").getAttribute("href") === href, start);
  }
  const selected = await active.getAttribute("href");
  const countLines = await page.locator("[data-counter]").evaluate((counter) => {
    const range = document.createRange();
    range.selectNodeContents(counter);
    return range.getClientRects().length;
  });
  assert.equal(countLines, 1, "The photo counter must fit on one line");
  const destination = new URL(selected, page.url());
  await page.keyboard.press("Enter");
  await page.waitForURL(destination.href);
  const photo = page.locator(destination.hash).locator("[data-gallery-item]");
  const shown = page.getByRole("dialog").locator("[data-lightbox-image]");
  await shown.waitFor({ state: "visible" });
  assert.equal(await shown.evaluate((img) => img.src), await photo.evaluate((link) => link.href));
  assert.equal(await shown.getAttribute("alt"), await photo.locator("img").getAttribute("alt"));
  await page.goBack();
  await page.waitForURL("/");
  await page.waitForFunction(href =>
    document.activeElement?.getAttribute("href") === href, selected);
  assert.equal(await active.getAttribute("href"), selected);
  assert.ok(await active.evaluate((link) => link === document.activeElement));
}

async function checkProofsWithoutScript(browser, baseURL) {
  const page = await browser.newPage({
    baseURL, javaScriptEnabled: false, reducedMotion: "reduce", viewport: { width: 320, height: 740 },
  });
  try {
    await page.goto("/");
    await page.locator(".masthead a[href='./archive.html']").click();
    await page.waitForURL("/archive.html");
    const photo = page.locator("[data-gallery-item]").first();
    const destination = new URL(await photo.getAttribute("href"), page.url());
    await photo.click();
    await page.waitForURL(destination.href);
  } finally {
    await page.close();
  }
}

async function checkSavedFilter(page) {
  await page.goto("/archive.html");
  const photo = page.locator("[data-photo-year]").first();
  const title = await photo.locator("figcaption span").innerText();
  const bookmark = photo.locator(".photo-save");
  await bookmark.click();
  const summary = page.locator("[data-open-filters]");
  await summary.click();
  await page.getByRole("searchbox").fill(title);
  await page.locator("[data-saved-filter]").click();
  await summary.click();
  const criteria = page.locator("[data-applied-filters]");
  const description = await criteria.innerText();
  assert.ok(description.includes(title) && description.includes("Saved photos"));
  assert.equal(await page.locator("[data-gallery-item]:visible").count(), 1);

  await bookmark.focus();
  await page.keyboard.press("Space");
  assert.ok(await page.locator("[data-gallery-empty]").isVisible());
  const reset = criteria.getByRole("button", { name: "Clear filters" });
  assert.ok(await reset.isVisible());
  assert.ok(await reset.evaluate((button) => button === document.activeElement));
  await page.keyboard.press("Enter");
  assert.ok(await criteria.isHidden());
  assert.ok(await summary.evaluate((element) => element === document.activeElement));
  assert.equal(
    await page.locator("[data-gallery-item]:visible").count(),
    await page.locator("[data-gallery-item]").count(),
  );
}

async function checkListeningRetry(page) {
  const libraryPath = "**/content/liked-songs.json";
  let releaseFailure;
  const gate = new Promise((resolve) => { releaseFailure = resolve; });
  await page.route(libraryPath, async (route) => {
    await gate;
    await route.abort("failed");
  }, { times: 1 });
  await page.goto("/recommendations.html");
  const picker = page.locator("[data-pick-song]");
  await picker.focus();
  try {
    await Promise.all([
      page.waitForRequest(libraryPath),
      page.keyboard.press("Enter"),
    ]);
    assert.ok(await picker.evaluate((button) => button === document.activeElement),
      "The loading picker must retain keyboard focus");
  } finally {
    releaseFailure();
  }
  await page.getByRole("button", { name: "Try again" }).waitFor();
  assert.ok(await picker.evaluate((button) => button === document.activeElement),
    "The failed request must leave the retry button focused");
  await page.keyboard.press("Enter");
  const song = page.locator("[data-song-result] h3 a");
  await song.waitFor({ state: "visible" });
  const first = await song.getAttribute("href");
  assert.match(first, /^https:\/\/open\.spotify\.com\/track\//);
  assert.ok(await picker.evaluate((button) => button === document.activeElement),
    "A successful retry must leave the picker focused");
  await page.keyboard.press("Enter");
  await page.waitForFunction((previous) =>
    document.querySelector("[data-song-result] h3 a")?.href !== previous, first);
  assert.match(await song.getAttribute("href"), /^https:\/\/open\.spotify\.com\/track\//);
}

async function checkPostcard(page) {
  await page.goto("/");
  await page.locator("[data-pair]").click();
  const songLink = page.locator("#pairing [data-song-result] h3 a");
  await songLink.waitFor();
  const songId = new URL(await songLink.getAttribute("href")).pathname.split("/").pop();
  const frameId = await page.locator("[data-caption]").evaluate(link => link.hash.slice(1));
  await page.locator("[data-send-frame]").click();
  await page.waitForURL(/archive\.html/);
  const print = page.locator("#postcard-photo");
  const song = page.locator("#postcard-track");
  await page.locator("[data-song-credit]").waitFor();
  assert.equal(await print.inputValue(), frameId);
  assert.equal(await song.inputValue(), songId);

  await print.selectOption("frame-56");
  await song.selectOption("5mtTAScDytxMMqZj14NmlN");
  await page.locator("#postcard-recipient").fill("Private Recipient");
  await page.locator("#postcard-note").fill("Private Message");
  await page.locator('[name="paper"][value="sage"]').check();
  await page.getByRole("button", { name: "Prepare downloads" }).click();
  for (const side of ["front", "back"]) {
    const save = page.locator(`[data-postcard-download="${side}"]`);
    await save.waitFor();
    const size = await save.evaluate(async link => {
      const image = new Image();
      image.src = link.href;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    });
    assert.deepEqual(size, [1440, 1008]);
    const [download] = await Promise.all([page.waitForEvent("download"), save.click()]);
    assert.equal(await download.failure(), null);
    assert.equal(download.suggestedFilename(), `david-wong-postcard-${side === "front" ? "photo" : "message"}.png`);
  }
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
  });
  await page.locator("[data-copy-card]").click();
  const shared = new URL(await page.locator("[data-card-link]").inputValue());
  assert.deepEqual([...shared.searchParams.keys()].sort(), ["paper", "postcard", "song"]);
  assert.equal(shared.searchParams.get("paper"), "sage");
  assert.doesNotMatch(shared.href, /Private|Recipient|Message/);
  await page.goto(shared.href);
  await page.locator("[data-song-credit]").waitFor();
  assert.equal(await print.inputValue(), "frame-56");
  assert.equal(await song.inputValue(), "5mtTAScDytxMMqZj14NmlN");
  assert.ok(await page.locator('[name="paper"][value="sage"]').isChecked());
  assert.equal(await page.locator("#postcard-recipient").inputValue(), "");
  assert.equal(await page.locator("#postcard-note").inputValue(), "");

  // Links from the previous homepage must still resolve outside the shuffle library.
  await page.goto("/?print=frame-56&song=5mtTAScDytxMMqZj14NmlN#postcard");
  await page.waitForURL(/archive\.html/);
  await page.locator("[data-song-credit]").waitFor();
  assert.equal(await print.inputValue(), "frame-56");
  assert.match(await page.locator("[data-song-credit]").innerText(), /love\./i);
  const listen = page.locator("[data-listen-card]");
  await listen.waitFor();
  assert.equal(await listen.getAttribute("href"), "https://open.spotify.com/track/5mtTAScDytxMMqZj14NmlN");
  await song.selectOption("");
  assert.ok(await listen.isHidden());
  assert.equal(await listen.getAttribute("href"), null);
}

const root = fileURLToPath(new URL("../", import.meta.url));
const server = createPreviewServer({ root });
server.listen(0, "127.0.0.1");
await once(server, "listening");
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_EXECUTABLE_PATH || undefined,
  });
  const baseURL = `http://127.0.0.1:${server.address().port}`;
  await checkProofsWithoutScript(browser, baseURL);
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 900 },
      hasTouch: width < 600,
      reducedMotion: width < 600 ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(10000);
    await page.route(/^https:\/\//, (route) => route.abort());
    await checkReel(page, width === 320);
    await checkSavedFilter(page);
    await checkListeningRetry(page);
    await checkPostcard(page);
    await page.close();
    console.log(`Verified reel navigation, Back focus, saved-filter recovery, Listening retry and postcard export/sharing at ${width}px.`);
  }
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
