import assert from "node:assert/strict";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createPreviewServer } from "../server.mjs";
import { photoColors } from "../photo-colors.js";

async function checkNavigation(page) {
  const menu = page.locator(".menu-toggle");
  const input = page.locator(".site-search input");
  const results = page.locator(".site-search nav a");
  const openSiteSearch = async () => {
    if (await menu.isVisible()) await menu.click();
    await page.getByRole("button", { name: "Search site" }).click();
    await input.waitFor();
    assert.ok(await input.evaluate(item => item === document.activeElement));
  };
  await page.goto("/notes.html");
  await openSiteSearch();
  await input.fill("no-results-12345");
  await page.locator(".site-search [role=status]").filter({ hasText: "No matches" }).waitFor();
  await input.press("Escape");
  assert.ok(await input.isHidden());
  const trigger = await menu.isVisible() ? menu : page.locator(".open-search");
  assert.ok(await trigger.evaluate(item => item === document.activeElement));
  await page.keyboard.press("Control+k");
  await input.fill("jimoa");
  await results.first().filter({ hasText: "Jimoa" }).waitFor();
  await input.press("Enter");
  await page.waitForURL("/work.html#jimoa");
  await page.waitForFunction(() => {
    const top = document.querySelector("#jimoa").getBoundingClientRect().top;
    return top >= document.querySelector(".masthead").getBoundingClientRect().bottom && top < innerHeight;
  });
  await openSiteSearch();
  await input.fill("Hakone");
  await results.first().filter({ hasText: "Hakone" }).waitFor();
  await input.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.waitForURL("/stories.html#map/hakone");
  await page.locator("#place-details").waitFor();
  await menu.click();
  assert.ok(await page.locator("#main-nav").isVisible());
  await menu.press("Escape");
  assert.ok(await menu.evaluate(item => item === document.activeElement));
  assert.ok(await page.locator("#place-details").isVisible());
  await menu.click();
  await page.locator('#main-nav a[href$="#contact"]').click();
  await page.waitForURL("/index.html#contact");
  await page.goBack();
  await page.waitForURL("/stories.html#map/hakone");
  await page.locator("#place-details").waitFor();
  assert.ok(await page.locator("#main-nav").isHidden());
  for (const [route, selector, frame] of [
    ["#stories/28", "[data-print]", "28"],
    ["#map/capitola/35", "[data-place-open]", "35"],
  ]) {
    await page.goto("/stories.html" + route);
    await page.waitForFunction(({ selector, frame }) =>
      document.querySelector(selector)?.href.endsWith("#frame-" + frame), { selector, frame });
    await page.locator(selector).press("Enter");
    await page.waitForURL("/archive.html#frame-" + frame);
    await page.locator("[data-lightbox][open]").waitFor();
    await page.goBack();
    await page.waitForURL("/stories.html" + route);
    await page.waitForFunction(selector => document.activeElement?.matches(selector), selector);
  }
}

async function checkMapToolbars(page) {
  const original = page.viewportSize();
  try {
    for (const width of [320, 390, 611, 667, 768, 801, 1081]) {
      await page.setViewportSize({ width, height: width < 600 ? 844 : 375 });
      for (const [route, selector] of [["#map", ".atlas-tools"], ["#map/iguazu/55/trip", ".trip-strip"]]) {
        await page.goto("/stories.html" + route);
        await page.locator(selector).waitFor();
        const header = await page.locator(".atlas-head").boundingBox();
        const tools = await page.locator(selector).boundingBox();
        assert.ok(header.y + header.height <= tools.y || header.x + header.width <= tools.x,
          "Photo navigation must clear " + selector + " at " + width);
        for (const item of await page.locator(".photo-nav a, .menu-toggle").all()) {
          const rect = await item.boundingBox();
          assert.ok(rect.width >= 44 && rect.height >= 44 && rect.x + rect.width <= width);
        }
      }
    }
  } finally {
    await page.setViewportSize(original);
  }
}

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
  const covers = page.locator(".cover-strip [data-cover]");
  assert.equal(await covers.count(), 6);
  for (const choice of await covers.all()) {
    const bounds = await choice.boundingBox();
    assert.ok(bounds.width >= 44 && bounds.height >= 44);
    if (page.viewportSize().width <= 390) await choice.tap();
    else await choice.click();
    const id = await choice.getAttribute("data-cover");
    await page.waitForFunction(id =>
      document.querySelector("[data-caption]").hash === "#frame-" + id, id);
    assert.equal(await choice.getAttribute("aria-pressed"), "true");
  }
  await covers.last().press("Home");
  await page.waitForFunction(() => document.querySelector("[data-caption]").hash === "#frame-66");
  if (page.viewportSize().width < 600) {
    const size = await active.boundingBox();
    assert.ok(size.width >= 44 && size.height >= 44, "Cover title is a visible touch target before focus");
  }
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
  const homeURL = page.url();
  assert.equal(new URL(homeURL).searchParams.get("cover"), returnToStart ? null : "24");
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
  await page.waitForURL(homeURL);
  await page.waitForFunction(href =>
    document.activeElement?.getAttribute("href") === href, selected);
  assert.equal(await active.getAttribute("href"), selected);
  assert.ok(await active.evaluate((link) => link === document.activeElement));
  await page.reload();
  await page.waitForFunction(href => document.querySelector("[data-caption]").getAttribute("href") === href, selected);
}

async function checkCoverGesture(page) {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Hide title" });
  await toggle.press("Enter");
  assert.equal(await page.locator("#cover-signature").evaluate(title => title.inert), true);
  await page.keyboard.press("Escape");
  assert.ok(await toggle.evaluate(button => button === document.activeElement));
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  const { width, height } = page.viewportSize();
  const drag = async () => {
    await page.mouse.move(.8 * width, .56 * height);
    await page.mouse.down();
    await page.mouse.move(.28 * width, .56 * height, { steps: 5 });
  };
  const reduced = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  await drag();
  assert.equal(await page.locator('[data-preview="24"]').count(), reduced ? 0 : 1);
  assert.equal(await page.locator("[data-caption]").getAttribute("href"), "./archive.html#frame-66");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await page.locator("[data-preview]").waitFor({ state: "detached" });
  assert.equal(await page.locator(".exposure-art").getAttribute("data-frame"), "66");
  const frame = "**/assets/photos/frame-24.webp";
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route(frame, async route => { await pending; await route.continue(); });
  try {
    await Promise.all([
      page.waitForRequest(frame),
      page.goto("/?cover=24", { waitUntil: "domcontentloaded" }),
    ]);
    await drag();
    await page.keyboard.press("Escape");
    await page.mouse.up();
  } finally {
    release();
    await page.unroute(frame);
  }
  await page.locator('.exposure-art[data-frame="24"]').waitFor();
  assert.equal(await page.locator("[data-caption]").innerText(), "Mountain lake");
  assert.equal(new URL(page.url()).searchParams.get("cover"), "24");
}

async function checkInterests(page) {
  await page.goto("/");
  const explore = page.locator(".explore");
  assert.ok(await explore.isVisible());
  await explore.click();
  await page.waitForFunction(() => {
    const rect = document.querySelector("#work-heading").getBoundingClientRect();
    return rect.top >= document.querySelector(".masthead").getBoundingClientRect().bottom && rect.bottom < innerHeight;
  });
  await page.locator("#music-tab").press("ArrowRight");
  await page.locator("#photography .interest-print").waitFor();
  assert.equal(await page.locator("#photography-tab").getAttribute("aria-selected"), "true");
  await page.locator("#photography-tab").press("End");
  await page.locator("[data-play]").click();
  await page.locator("#golf[open]").waitFor();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.activeElement?.id === "play-golf");
  await page.reload();
  await page.locator("#golf-course .interest-print").waitFor();
  await page.goto("/index.html#listening");
  await page.locator("#listening").waitFor();
  await page.goto("/index.html#play-golf");
  await page.locator("[data-play]").waitFor();
  await page.waitForFunction(() => document.activeElement?.id === "play-golf");
  assert.equal(await page.locator(".interest:visible").count(), 1);
}

async function checkPrints(page) {
  await page.goto("/notes.html");
  const slider = page.locator("[data-tones] input");
  assert.equal(await slider.inputValue(), "50");
  await slider.press("Home");
  assert.equal(await slider.inputValue(), "0");
  assert.equal(await page.locator(".tone-options [value='0']").getAttribute("aria-pressed"), "true");
  await slider.press("End");
  assert.equal(await slider.inputValue(), "100");
  await page.locator(".tone-options [value='0']").click();
  assert.equal(await slider.inputValue(), "0");
  const rect = await slider.boundingBox();
  await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
  assert.ok(Math.abs(Number(await slider.inputValue()) - 50) <= 1);
  await page.goto("/about.html");
  const prints = page.locator("[data-album]");
  await prints.locator("button").first().press("End");
  await prints.locator("button").last().press("ArrowLeft");
  await prints.locator("img[data-date='September 2025']:not([hidden])").waitFor();
  assert.equal(await prints.locator("[aria-live]").textContent(), "September 2025");
  assert.equal(await prints.locator("button[aria-pressed=true]").count(), 1);
  await page.goto("/work.html");
  const index = page.locator("#project-index");
  await index.locator("a[href='#jimoa']").press("Enter");
  await page.waitForFunction(() => document.activeElement?.id === "jimoa");
  if (page.viewportSize().width < 600) {
    await page.locator("#jimoa a[href='#project-index']").click();
    await page.waitForFunction(() => document.activeElement?.id === "project-index");
  }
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
    await page.goto("/notes.html");
    await page.locator("[data-tones] img").waitFor();
    assert.ok(await page.locator("[data-tones] input").isHidden());
    await page.goto("/stories.html");
    await page.locator("[data-print] img").waitFor();
    assert.equal(await page.locator("[data-print]").getAttribute("href"), "./archive.html#frame-55");
  } finally {
    await page.close();
  }
}

async function checkPalette(page) {
  await page.goto("/archive.html#photo-archive");
  const visible = page.locator("[data-photo-year]:visible");
  const original = await visible.evaluateAll(items => items.map(item => item.id));
  const ribbon = page.getByRole("group", { name: "Filter photographs by color" });
  assert.equal(await ribbon.getByRole("button").count(), Object.keys(photoColors).length);
  for (const [family, colors] of Object.entries(photoColors)) {
    const choice = ribbon.getByRole("button", { name: family, exact: true });
    const box = await choice.boundingBox();
    assert.ok(box.width >= 44 && box.height >= 44 && box.x + box.width <= page.viewportSize().width);
    await choice.press("Space");
    assert.equal(await choice.getAttribute("aria-pressed"), "true");
    const ids = colors.map(([id]) => "frame-" + id);
    assert.deepEqual(await visible.evaluateAll(items => items.map(item => item.id)), original.filter(id => ids.includes(id)));
  }
  await page.locator("[data-layout=sheet]").click();
  await visible.first().locator("[data-gallery-item]").click();
  await page.locator("[data-lightbox-next]").click();
  assert.ok((await page.locator("[data-lightbox-caption]").innerText()).includes(await visible.nth(1).locator("img").getAttribute("alt")));
  await page.keyboard.press("Escape");
  await page.locator("[data-layout=index]").click();
  await page.locator("[data-layout=grid]").click();
  await page.locator("[data-open-filters]").click();
  await page.getByRole("searchbox").fill("no-such-frame");
  assert.ok(await page.locator("[data-gallery-empty]").isVisible());
  await page.locator("[data-clear-filters]").click();
  assert.equal(await ribbon.locator('[aria-pressed="true"]').count(), 0);
  assert.equal(await visible.count(), original.length);
  await page.locator("[data-open-filters]").click();
  assert.ok(await page.locator("#photo-tools").isHidden());
  await ribbon.getByRole("button").first().click();
  await ribbon.getByRole("button").first().click();
  assert.equal(await visible.count(), original.length);
}

async function checkPrintRecovery(page) {
  await page.goto("/archive.html#photo-archive");
  await page.locator("#frame-53 [data-gallery-item]").click();
  const full = page.locator("[data-lightbox-image]");
  await full.waitFor();
  await page.route("**/assets/photos/frame-54.webp", route => route.abort(), { times: 1 });
  await page.keyboard.press("ArrowRight");
  const retry = page.locator("[data-photo-retry]");
  await retry.waitFor();
  await page.waitForFunction(() => !!document.querySelector(".print-proof")?.naturalWidth);
  assert.match(await page.locator(".print-proof").getAttribute("src"), /small\/frame-54\.webp$/);
  assert.match(await page.locator("[data-lightbox-caption]").innerText(), /Frame 02/);
  assert.ok(await page.locator("[data-zoom]").isDisabled());
  await retry.press("Enter");
  await full.waitFor();
  assert.match(await full.getAttribute("src"), /photos\/frame-54\.webp$/);
  await page.locator(".print-proof").waitFor({ state: "detached" });
  await page.locator("[data-zoom]").click();
  assert.equal(await page.locator("[data-zoom]").getAttribute("aria-pressed"), "true");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.activeElement?.closest("figure")?.id === "frame-53");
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

async function checkPhotoShortcuts(page) {
  await page.goto("/about.html");
  await page.keyboard.press("Control+k");
  const input = page.locator(".site-search input");
  await input.fill("Frame 31");
  await page.locator('.site-search a[href="./archive.html#frame-02"]').waitFor();
  await input.press("Enter");
  await page.locator("[data-lightbox][open]").waitFor();
  assert.match(await page.locator("[data-lightbox-caption]").innerText(), /Frame 31/);
  await page.locator("[data-lightbox-close]").click();
  if (page.viewportSize().width > 800) return;

  await page.goto("/archive.html#postcard");
  await page.locator("#postcard-note").fill("A draft");
  await page.locator('#postcard .photo-nav a[href="#photo-archive"]').click();
  const photo = page.locator("#frame-02 [data-gallery-item]");
  await photo.evaluate(link => link.scrollIntoView({ block: "center", behavior: "instant" }));
  const shortcuts = page.locator("[data-gallery-shortcuts]");
  await shortcuts.waitFor();
  assert.ok((await shortcuts.boundingBox()).y >= (await page.locator(".masthead").boundingBox()).height);
  await page.locator("[data-jump-filters]").tap();
  await page.locator("#photo-tools").waitFor();
  await page.locator("[data-open-filters]").click();
  await page.waitForFunction(() => document.activeElement?.matches("[data-gallery-item]"));
  await shortcuts.locator("a").tap();
  await page.waitForURL("/archive.html#postcard");
  assert.equal(await page.locator("#postcard-note").inputValue(), "A draft");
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
  const second = await song.getAttribute("href");
  const recent = page.locator("[data-recent-songs] button");
  assert.equal(await recent.count(), 2);
  await recent.last().press("Enter");
  assert.equal(await song.getAttribute("href"), first);
  assert.equal(await recent.last().getAttribute("aria-pressed"), "true");
  assert.ok(await recent.last().evaluate(button => document.activeElement === button));
  const card = new URL(await page.locator("[data-music-card]").evaluate(link => link.href));
  assert.equal(card.searchParams.get("song"), first.split("/").at(-1));
  await picker.click();
  assert.ok(![first, second].includes(await song.getAttribute("href")),
    "Revisiting a pick must not consume or reset the shuffle");
  for (let i = 0; i < 3; i++) await picker.click();
  assert.equal(await recent.count(), 4);
  assert.equal(await recent.first().getAttribute("aria-pressed"), "true");
}

async function checkPostcard(page) {
  await page.goto("/");
  await page.locator("[data-pair]").click();
  const songLink = page.locator("#pairing [data-song-result] h3 a");
  await songLink.waitFor();
  const songId = new URL(await songLink.getAttribute("href")).pathname.split("/").pop();
  await page.locator("#pairing [data-pick-song]").click();
  await page.locator("#pairing [data-recent-songs] button").last().click();
  assert.ok((await songLink.getAttribute("href")).endsWith(songId));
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
  for (const side of ["front", "back", "front", "back"]) {
    await page.locator('[data-postcard-side="' + side + '"]').press("Enter");
    assert.equal(await page.locator("[data-postcard-side][aria-pressed=true]").getAttribute("data-postcard-side"), side);
  }
  await page.locator(".turning-side").waitFor({ state: "detached" });
  assert.match(await page.locator("[data-postcard-preview]").getAttribute("aria-label"), /Message side.*Private Message/);
  await page.locator('[name="paper"][value="match"]').check();
  const paperColor = () => page.locator("[data-postcard-preview]").evaluate(canvas =>
    Array.from(canvas.getContext("2d").getImageData(5, 5, 1, 1).data));
  const blue = await paperColor();
  await print.selectOption("frame-42");
  const warm = await paperColor();
  assert.ok(blue[2] > blue[0] && warm[0] > warm[2]);
  await print.selectOption("frame-56");
  await page.waitForFunction(() => document.querySelector('[data-postcard-form] [type=submit]').getAttribute("aria-disabled") === "false");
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

async function checkAtlasNavigation(page) {
  await page.goto("/stories.html#map");
  const region = page.locator(".atlas-regions");
  const year = page.locator(".atlas-years");
  await page.locator("#visited-areas path[data-region='Australia']").waitFor({ state:"attached" });
  // Select inland Australia on the rendered map, away from the photo stacks.
  const point = await page.locator("#visited-areas").evaluate(group => {
    const transform = group.getScreenCTM();
    const p = new DOMPoint(31600, 11500).matrixTransform(transform);
    const worldWidth = 36000 * transform.a;
    return { x:p.x - Math.round((p.x - innerWidth/2)/worldWidth)*worldWidth, y:p.y };
  });
  if (page.viewportSize().width < 600) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  assert.equal(await region.inputValue(), "Australia");
  await page.goBack();
  await page.waitForFunction(() => document.querySelector(".atlas-regions").value === "");
  await region.selectOption("Cayman Islands");
  await page.reload();
  assert.equal(await region.inputValue(), "Cayman Islands");
  assert.equal(await page.locator("[data-results]").textContent(), "Cayman Islands · Visited");
  const clear = page.getByRole("button", { name: "Clear map filters" });
  await clear.click();
  assert.equal(await region.inputValue(), "");
  assert.equal(new URL(page.url()).hash, "#map");
  await region.selectOption("California");
  await year.selectOption("2024");
  await page.reload();
  assert.equal(await region.inputValue(), "California");
  assert.equal(await year.inputValue(), "2024");
  assert.ok(await page.locator("#place-details").isHidden());
  const discover = page.getByRole("button", { name:"Surprise me" });
  const visited = new Set();
  for (let n=0; n<3; n++) {
    await discover.click();
    await page.locator("#place-details").waitFor();
    assert.ok(await page.locator("[data-place-open]").isVisible());
    assert.match(await page.locator("[data-place-date]").innerText(), /California, US .*2024/);
    visited.add(await page.locator("[data-place-name]").innerText());
  }
  assert.equal(visited.size, 3);
  if (page.viewportSize().width < 600) {
    await page.goto("/stories.html#map/santa-monica?region=California&year=2024");
    await page.waitForFunction(() => document.querySelector("[data-place-name]").textContent === "Santa Monica");
    const photo = await page.locator("[data-place-open]").boundingBox();
    const meta = await page.locator("[data-place-date]").boundingBox();
    assert.ok(photo.x + photo.width <= meta.x, "Photo must fit beside the place name and date");
  }
  await page.locator("[data-place-close]").click();
  await page.reload();
  assert.ok(await page.locator("#place-details").isHidden());
  assert.equal(await region.inputValue(), "California");
  await clear.click();
  assert.equal(await year.inputValue(), "0");
  await page.goto("/stories.html#map?region=Nowhere&year=1234");
  await page.waitForFunction(() => document.querySelector(".atlas-regions").value === "");
  assert.equal(await region.inputValue(), "");
  assert.equal(await year.inputValue(), "0");
  assert.ok(await page.locator(".empty-atlas").isHidden());
}

async function checkStoriesAndMap(page) {
  const $ = selector => page.locator(selector);
  await page.goto("/stories.html#stories/unknown");
  assert.equal(await $("[data-print]").getAttribute("href"), "./archive.html#frame-55");
  assert.ok(await $(".story-contents a").count() >= 6);
  assert.equal(await $(".story-shelf a").count(), 5);
  await $("[data-print]").press("ArrowRight");
  assert.equal(await $("[data-print]").getAttribute("href"), "./archive.html#frame-28");
  const tones = new Map(Object.values(photoColors).flat());
  assert.equal(await $("[data-reader]").evaluate(el => el.style.getPropertyValue("--print-ink")), tones.get("28"));
  assert.equal(await $("[data-reader]").evaluate(el => el.style.getPropertyValue("--story-read")), "0.4");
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
        if (document.elementFromPoint(x,y)?.matches(".terrain, .terrain-detail, .terrain-detail img, [data-world]")) return { x, y };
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
  assert.match(page.url(), /#map\/fairbanks\?year=2024$/);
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
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await checkNavigation(page);
    if (width === 390) await checkMapToolbars(page);
    await checkPhotosEntry(page);
    await checkReel(page, width === 320);
    await checkCoverGesture(page);
    await checkInterests(page);
    await checkPrints(page);
    await checkPalette(page);
    if (width !== 320) await checkPrintRecovery(page);
    await checkSavedFilter(page);
    await checkPhotoShortcuts(page);
    await checkListeningRetry(page);
    await checkPostcard(page);
    await checkAtlasNavigation(page);
    await checkStoriesAndMap(page);
    assert.deepEqual(pageErrors, []);
    await page.close();
    console.log(`Verified menus, search, gestures, interest tabs, Work, Notes, album, color filters, viewer, saved photos, recent songs, postcards, stories and map at ${width}px.`);
  }
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
