import assert from "node:assert/strict";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createPreviewServer } from "../server.mjs";

async function checkReel(page, returnToStart) {
  await page.goto("/");
  const active = page.locator("[data-reel] a[tabindex='0']");
  await active.waitFor();
  const start = await active.getAttribute("href");
  const proofs = page.getByRole("navigation", { name: "Choose a photograph" }).getByRole("link");
  assert.equal(await proofs.count(), 5);
  const openingProof = await page.locator(".proof-strip [aria-current='true']").getAttribute("href");
  for (const proof of await proofs.all()) {
    const bounds = await proof.boundingBox();
    assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= page.viewportSize().width);
    assert.ok(bounds.width >= 44 && bounds.height >= 44, "Each proof must provide a full touch target");
    if (page.viewportSize().width <= 390) await proof.tap();
    else await proof.click();
    const selectedId = await proof.getAttribute("href");
    assert.equal(await proof.getAttribute("aria-current"), "true");
    assert.equal(await active.evaluate((link) => "#" + link.parentElement.id), selectedId);
  }
  const openingChoice = page.locator(`.proof-strip a[href="${openingProof}"]`);
  await openingChoice.focus();
  await page.keyboard.press("Enter");
  assert.equal(await active.getAttribute("href"), start);
  assert.ok(await active.evaluate((link) => link === document.activeElement));
  await active.focus();
  await page.keyboard.press("ArrowRight");
  assert.notEqual(await active.getAttribute("href"), start, "The arrow key must select a different print");
  if (returnToStart) await page.keyboard.press("ArrowLeft");
  const selected = await active.getAttribute("href");
  assert.ok(await active.evaluate((link) => link === document.activeElement));
  const countLines = await page.locator(".reel-position").evaluate((counter) => {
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
  await page.waitForFunction(
    (href) => document.activeElement?.getAttribute("href") === href,
    selected,
  );
  // Let scroll snapping settle after the browser restores the page.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  assert.equal(await active.getAttribute("href"), selected);
  assert.ok(await active.evaluate((link) => link === document.activeElement));
}

async function checkProofsWithoutScript(browser, baseURL) {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 320, height: 740 } });
  try {
    await page.goto("/");
    const choice = page.getByRole("navigation", { name: "Choose a photograph" }).getByRole("link").last();
    const hash = await choice.getAttribute("href");
    await choice.click();
    await page.waitForURL(new URL(hash, baseURL).href);
    await page.waitForFunction((id) => {
      const frame = document.querySelector(id).getBoundingClientRect();
      const reel = document.querySelector("[data-reel]").getBoundingClientRect();
      return Math.abs(frame.left + frame.width / 2 - reel.left - reel.width / 2) <= 2;
    }, hash);
    const photo = page.locator(hash).getByRole("link");
    const destination = new URL(await photo.getAttribute("href"), baseURL);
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
  const summary = page.locator("[data-gallery-toolbar] summary");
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
  const lastProof = page.locator(".proof-strip a").last();
  await lastProof.click();
  const frame = page.locator(".reel-frame:has(a[tabindex='0']) a");
  const frameId = await frame.evaluate((link) => link.hash.slice(1));
  await page.locator("[data-next-track]").click();
  const songId = await page.locator("[data-album-track]:visible").evaluate(
    (link) => new URL(link.href).pathname.split("/").pop(),
  );
  const make = page.getByRole("button", { name: "Make a postcard" });
  await make.click();
  const dialog = page.getByRole("dialog", { name: "Your postcard" });
  const print = dialog.getByRole("combobox", { name: "Photograph", exact: true });
  const song = dialog.getByRole("combobox", { name: "Song", exact: true });
  assert.equal(await print.inputValue(), frameId);
  assert.equal(await song.inputValue(), songId);
  await print.selectOption({ index: 0 });
  await song.selectOption({ index: 2 });
  const chosenPrint = await print.inputValue();
  const chosenSong = await song.inputValue();
  const save = dialog.getByRole("link", { name: "Save image" });
  await save.waitFor();
  const size = await save.evaluate(async (link) => {
    const image = new Image();
    image.src = link.href;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  });
  assert.deepEqual(size, [1800, 1200]);
  const [download] = await Promise.all([page.waitForEvent("download"), save.click()]);
  assert.equal(download.suggestedFilename(), `david-wong-${chosenPrint}-postcard.jpg`);
  // Exercise the copy fallback as it appears in browsers without clipboard access.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
  });
  await dialog.getByRole("button", { name: "Copy link" }).click();
  const shared = await dialog.getByRole("textbox", { name: "Postcard link" }).inputValue();
  await page.goto(shared);
  await save.waitFor();
  assert.equal(await print.inputValue(), chosenPrint);
  assert.equal(await song.inputValue(), chosenSong);
  await page.keyboard.press("Escape");
  assert.ok(await dialog.isHidden());
  await page.waitForFunction(() =>
    document.activeElement === document.querySelector("[data-make-postcard]") && !location.hash,
  );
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
