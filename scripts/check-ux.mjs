import assert from "node:assert/strict";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createPreviewServer } from "../server.mjs";

async function checkPhotosEntry(page) {
  await page.goto("/recommendations.html#artists");
  const menu = page.locator(".menu-toggle");
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("link", { name: "Photos", exact: true }).click();
  await page.waitForURL("/stories.html#map");
  await page.locator("[data-world]").waitFor();
  assert.ok(await page.locator("#place-details").isHidden());
  await page.getByRole("link", { name: "All photos" }).click();
  await page.waitForURL("/archive.html#photo-archive");
  await page.locator("#photo-archive").waitFor();
  await page.goBack();
  await page.waitForURL("/stories.html#map");
  await page.locator("[data-world]").waitFor();
  await page.goto("/archive.html");
  await page.waitForURL("/stories.html#map");
  await page.locator("[data-world]").waitFor();
}

async function checkReel(page, returnToStart) {
  await page.goto("/archive.html#main");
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
    await page.locator(".masthead a[href='./stories.html#map']").click();
    await page.getByRole("link", { name: "All photos" }).click();
    await page.waitForURL("/archive.html#photo-archive");
    const photo = page.locator("[data-gallery-item]").first();
    const destination = new URL(await photo.getAttribute("href"), page.url());
    await photo.click();
    await page.waitForURL(destination.href);
    await page.goto("/work.html#jimoa");
    await page.locator("#jimoa .app-poster img").waitFor();
    await page.goto("/stories.html");
    await page.locator("[data-print] img").waitFor();
    assert.equal(await page.locator("[data-print]").getAttribute("href"), "./archive.html#frame-55");
  } finally {
    await page.close();
  }
}

async function checkSavedFilter(page) {
  await page.goto("/archive.html#photo-archive");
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

async function checkStoriesAndMap(page) {
  const errors = [];
  const onError = error => errors.push(error.message);
  page.on("pageerror", onError);
  const $ = selector => page.locator(selector);
  await page.goto("/stories.html#stories/unknown");
  assert.equal(await $("[data-print]").getAttribute("href"), "./archive.html#frame-55");
  assert.ok(await $(".story-contents a").count() >= 6);
  assert.equal(await $(".story-shelf a").count(), 5);
  await $("[data-print]").press("ArrowRight");
  assert.equal(await $("[data-print]").getAttribute("href"), "./archive.html#frame-28");
  const art = await $("[data-print]").boundingBox();
  const y = art.y + art.height / 2;
  await page.mouse.move(art.x + art.width * .75, y);
  await page.mouse.down();
  await page.mouse.move(art.x + art.width * .25, y, { steps: 6 });
  await page.mouse.up();
  assert.equal(await $("[data-print]").getAttribute("href"), "./archive.html#frame-45");
  assert.match(page.url(), /stories\.html#stories\/45$/);
  await $(".story-contents a").nth(1).click();
  assert.equal(await $("[data-print]").getAttribute("href"), "./archive.html#frame-71");
  await $(".story-shelf a").nth(1).click();
  assert.equal(await $("[data-print]").getAttribute("href"), "./archive.html#frame-70");
  await $("[data-locate]").click();
  await $("[data-atlas]").waitFor();
  assert.equal(await $("[data-place-name]").innerText(), "Hakone");
  assert.equal(await $(".atlas-index, .place-list").count(), 0);
  assert.ok(await $("[data-world]").evaluate(map => map.clientHeight === innerHeight && map.clientWidth === innerWidth));
  await $("[data-map-trip]").click();
  await $(".trip-strip").waitFor();
  assert.match(await $("[data-results]").textContent(), /^3 places/);
  assert.equal(await $("[data-trip-frames] a").count(), 4);
  await $("[data-trip-frames] a").last().click();
  assert.equal(await $("[data-place-name]").innerText(), "Jiufen");
  assert.match(page.url(), /#map\/jiufen\/69\/trip$/);
  await $("[data-trip-close]").click();
  assert.equal(await $("[data-place-open]").getAttribute("href"), "./archive.html#frame-69");
  assert.ok(parseInt(await $("[data-results]").textContent()) >= 40);
  await $("[data-place-close]").click();
  assert.ok(await $("#place-details").isHidden());
  await $(".reopen-place").click();
  assert.ok(await $("#place-details").isVisible());
  await $("[data-place-close]").click();
  await $("[data-zoom=reset]").click();
  await page.waitForFunction(() => document.querySelector("[data-zoom=out]").disabled);
  const pins = $("[data-world] button:visible");
  assert.ok(await pins.count() > 1);
  const blank = await $("[data-world]").evaluate(map => {
    const rect = map.getBoundingClientRect();
    for (let y = rect.top + 50; y < rect.bottom - 80; y += 40) {
      for (let x = rect.left + 30; x < rect.right - 100; x += 40) {
        if (document.elementFromPoint(x,y)?.matches(".map-points")) return { x, y };
      }
    }
  });
  assert.ok(blank);
  const position = () => $(".terrain").evaluate(node => node.style.backgroundPosition);
  const start = await position();
  await page.mouse.move(blank.x, blank.y);
  await page.mouse.down();
  await page.mouse.move(blank.x+60, blank.y, {steps:8});
  await page.mouse.up();
  await page.waitForFunction(initial => document.querySelector(".terrain").style.backgroundPosition !== initial, start);
  await $("[data-world]").press("Home");
  await page.waitForFunction(initial => document.querySelector(".terrain").style.backgroundPosition === initial, start);
  const pin = pins.nth(await pins.evaluateAll(buttons => buttons.findIndex(button => {
    const {x,y,width,height} = button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(x+width/2,y+height/2));
  })));
  if (page.viewportSize().width < 600) await pin.tap();
  else await pin.click();
  await page.waitForFunction(() => !document.querySelector("[data-zoom=out]").disabled);
  const search = $("#find-place");
  const regions = $(".atlas-regions");
  await $("#visited-areas path[data-region='Canada']").waitFor({ state: "attached" });
  for (const area of ["Virginia","New Jersey","Washington, DC","Cayman Islands","United Kingdom","France","Germany",
    "Italy","Switzerland","Netherlands","China","Australia","New Zealand"]) {
    await regions.selectOption(area);
    assert.deepEqual(await $("#visited-areas path").evaluateAll(paths =>
      paths.filter(path => getComputedStyle(path).display !== "none").map(path => path.dataset.region)), [area]);
    assert.equal(await $(".map-pin:visible").count(), 0);
    assert.ok(await $(".empty-atlas").isHidden() && await $("#place-details").isHidden());
    assert.equal(await $("[data-results]").textContent(), area + " · Visited");
    if (area === "Washington, DC" || area === "Cayman Islands") {
      await page.waitForFunction(name => Array.from(document.querySelectorAll(".cartography span"))
        .some(label => label.textContent === name && !label.hidden), area);
    }
  }
  await $(".atlas-years").selectOption("2024");
  assert.ok(await $(".empty-atlas").isVisible());
  await $("[data-reset-filters]").click();
  await search.fill("UK");
  assert.equal(await $("[data-results]").textContent(), "United Kingdom · Visited");
  await search.fill("cayman");
  assert.equal(await $("[data-results]").textContent(), "Cayman Islands · Visited");
  for (const query of ["DC", "Washington DC", "District of Columbia"]) {
    await search.fill(query);
    assert.equal(await $("[data-results]").textContent(), "Washington, DC · Visited");
  }
  await search.fill("");
  await regions.selectOption("Canada");
  assert.equal(await $("[data-place-name]").innerText(), "British Columbia");
  assert.equal(await $("#visited-areas path").evaluateAll(paths =>
    paths.filter(path => getComputedStyle(path).display !== "none").map(path => path.dataset.region).join()), "Canada");
  await $(".atlas-years").selectOption("2024");
  await $("[data-reset-filters]").click();
  assert.equal(await regions.inputValue(), "");
  assert.equal(await $(".atlas-years").inputValue(), "0");
  await regions.selectOption("Ohio");
  assert.equal(await $("[data-place-name]").innerText(), "Ohio");
  await regions.selectOption("Austria");
  assert.equal(await $("[data-place-name]").innerText(), "Vienna");
  if (page.viewportSize().width < 600) {
    for (let i=0; i<2; i++) await $("[data-zoom=in]").click();
    const vienna = await $(".map-pin[aria-pressed=true]").boundingBox();
    assert.ok(vienna.y > 116 && vienna.y+vienna.height < (await $("#place-details").boundingBox()).y);
  }
  await regions.selectOption("");
  await search.fill("iguazu");
  assert.equal(await $("[data-place-name]").innerText(), "Iguazú Falls");
  await search.fill("no-match-here");
  await $("[data-reset-filters]").click();
  await search.fill("Las Vegas");
  assert.ok(await $("[data-place-open]").isVisible());
  assert.match(await $("[data-place-open]").getAttribute("href"), /covers\/las-vegas\.webp$/);
  await $("[data-place-open]").click();
  await $("#cover-viewer[open]").waitFor();
  await page.keyboard.press("Escape");
  await $("#cover-viewer").waitFor({ state: "hidden" });
  assert.ok(await $("#place-details").isVisible());
  await $(".atlas-years").selectOption("2018");
  assert.ok(await $("[data-place-open]").isHidden());
  assert.ok(await $("[data-place-card]").isHidden());
  assert.equal(await $(".place-nearby a").count(), 3);
  await $(".atlas-years").selectOption("0");
  await search.clear();
  await search.fill("Capitola");
  assert.equal(await $("[data-place-open]").getAttribute("href"), "./archive.html#frame-35");
  await search.clear();
  await $(".atlas-years").selectOption("2024");
  await search.fill("Fairbanks");
  assert.ok(await $("[data-place-open]").isHidden());
  assert.match(page.url(), /#map\/fairbanks$/);
  assert.equal(await $(".atlas-years").inputValue(), "2024");
  await search.fill("Los Angeles");
  assert.equal(await $("[data-place-name]").innerText(), "Los Angeles");
  assert.ok(await $("[data-place-next]").isHidden());
  await $(".atlas-years").selectOption("0");
  await $("[data-place-next]").click();
  assert.equal(await $("[data-place-open]").getAttribute("href"), "./archive.html#frame-60");
  await $(".map-pin[aria-pressed=true] img[data-frame='60']").waitFor();
  await $("[data-zoom=reset]").click();
  await page.waitForFunction(() => document.querySelector("[data-zoom=out]").disabled);
  for (const percent of [180,324,583,1050]) {
    await $("[data-zoom=in]").click();
    await page.waitForFunction(value => document.querySelector("[data-map-status]").textContent === "Zoom " + value + " percent", percent);
  }
  await page.waitForFunction(() => Array.from(document.querySelectorAll(".terrain-detail img")).some(img => img.naturalWidth > 0));
  await $("[data-read-story]").click();
  await $("[data-reader]").waitFor();
  assert.equal(await $("[data-print]").getAttribute("href"), "./archive.html#frame-60");
  await $("[data-card]").click();
  await $("[data-song-credit]").waitFor();
  assert.equal(await $("#postcard-photo").inputValue(), "frame-60");
  assert.equal(await $("#postcard-track").inputValue(), "0SpkyS1Q4MD8GaVcP5YjT4");
  await page.goBack();
  await $("[data-locate]").click();
  await $("[data-atlas]").waitFor();
  assert.equal(await $("[data-place-open]").getAttribute("href"), "./archive.html#frame-60");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.route("**/assets/atlas-*.webp", route => route.abort());
  await page.goto("/stories.html?fallback#map/hakone/70");
  await $(".map-unavailable").waitFor();
  await search.fill("Fairbanks");
  assert.equal(await $("[data-place-name]").innerText(), "Fairbanks");
  await $("[data-place-open]").click();
  await $("[data-lightbox][open]").waitFor();
  const locate = $("[data-lightbox-caption] a");
  assert.equal(await locate.getAttribute("href"), "./stories.html#map/fairbanks/01");
  await $("[data-lightbox-next]").click();
  assert.equal(await $("[data-lightbox-caption] a").count(), 0);
  page.off("pageerror", onError);
  assert.deepEqual(errors, []);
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
    await checkPhotosEntry(page);
    await checkReel(page, width === 320);
    await checkSavedFilter(page);
    await checkListeningRetry(page);
    await checkPostcard(page);
    await checkStoriesAndMap(page);
    await page.close();
    console.log(`Verified gallery, Back focus, saved filters, song retry, postcards, stories and map at ${width}px.`);
  }
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
