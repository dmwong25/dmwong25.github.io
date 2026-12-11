export function createSongDraw(tracks, random = Math.random) {
  let bag = [];
  let previous;
  return () => {
    if (!bag.length) {
      bag = [...tracks];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.length > 1 && bag.at(-1) === previous) {
        [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]];
      }
    }
    previous = bag.pop();
    return previous;
  };
}

export function validateSongLibrary(tracks) {
  if (!Array.isArray(tracks) || !tracks.length)
    throw new Error("The song collection must contain at least one track");

  const hasText = (value) =>
    typeof value === "string" && value.trim().length > 0;
  const isPublicLink = (value, type) =>
    typeof value === "string" &&
    new RegExp(`^https://open\\.spotify\\.com/${type}/[A-Za-z0-9]+$`).test(
      value,
    );
  const isImageLink = (value) => {
    if (typeof value !== "string") return false;
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password;
    } catch {
      return false;
    }
  };
  const seen = new Set();
  for (const track of tracks) {
    if (
      !track ||
      !hasText(track.title) ||
      !isPublicLink(track.url, "track") ||
      seen.has(track.url) ||
      !Array.isArray(track.artists) ||
      !track.artists.length ||
      track.artists.some(
        (artist) =>
          !artist ||
          !hasText(artist.name) ||
          !isPublicLink(artist.url, "artist"),
      ) ||
      ["cover", "coverFallback"].some(
        (key) => track[key] !== undefined && !isImageLink(track[key]),
      )
    ) {
      throw new Error(
        "The song collection contains an invalid or duplicate track",
      );
    }
    seen.add(track.url);
  }
  return tracks;
}

export async function loadSongLibrary({
  fetcher = globalThis.fetch,
  timeoutMs = 10000,
} = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher("./content/liked-songs.json", {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("Could not load songs");
    return validateSongLibrary(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}

const picker =
  typeof document !== "undefined" &&
  document.querySelector("[data-song-picker]");
if (picker) {
  picker.hidden = false;
  const initials = name => name.trim().split(/\s+/).slice(0, 2)
    .map(word => Array.from(word)[0]).join("").toLocaleUpperCase();
  // The favorite links keep their title and a typographic cover offline.
  for (const image of document.querySelectorAll(".pick-art img")) {
    const fallback = () => {
      const title = image.closest(".pick").querySelector(".pick-title").textContent;
      image.parentElement.dataset.initials = initials(title);
      image.parentElement.setAttribute("aria-hidden", "true");
      image.remove();
    };
    if (image.complete && !image.naturalWidth) fallback();
    else image.addEventListener("error", fallback, { once: true });
  }
  const musicCard = picker.querySelector("[data-music-card]");
  const button = picker.querySelector("[data-pick-song]");
  const status = picker.querySelector("[data-picker-status]");
  const result = picker.querySelector("[data-song-result]");
  let draw;
  let total;
  const link = (text, url) => {
    const anchor = document.createElement("a");
    anchor.textContent = text;
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    return anchor;
  };
  // These picks live only on this page. Replaying one never advances the shuffle.
  const recent = picker.querySelector("[data-recent-songs]");
  const recentHeading = recent.firstElementChild;
  const recentLimit = 4;
  const nameOf = track => track.title + " by " + track.artists.map(artist => artist.name).join(", ");
  function sleeve(track, size) {
    const art = document.createElement("span");
    art.className = "song-artwork";
    art.setAttribute("aria-hidden", "true");
    art.dataset.initials = initials(track.title);
    const hue = [...track.title].reduce((n, letter) => (31 * n + letter.codePointAt(0)) % 360, 0);
    art.style.setProperty("--record-label", "hsl(" + hue + "deg 48% 76%)");
    if (!track.cover) return art;
    const image = new Image(size, size);
    image.alt = "";
    image.addEventListener("error", () => {
      if (track.coverFallback && image.getAttribute("src") !== track.coverFallback) {
        image.src = track.coverFallback;
      } else image.remove();
    });
    image.src = track.cover;
    art.append(image);
    return art;
  }
  function remember(track) {
    const pick = document.createElement("button");
    pick.type = "button";
    pick.title = nameOf(track);
    pick.setAttribute("aria-label", pick.title);
    pick.append(sleeve(track, 44));
    pick.addEventListener("click", () => showTrack(track, pick));
    recentHeading.after(pick);
    const picks = recent.querySelectorAll("button");
    if (picks.length > recentLimit) recent.lastElementChild.remove();
    recent.hidden = picks.length < 2;
    return pick;
  }
  function showTrack(track, selected) {
    for (const choice of recent.querySelectorAll("button")) {
      choice.setAttribute("aria-pressed", String(choice === selected));
    }
    const artwork = sleeve(track, 160);
    const copy = document.createElement("div");
    copy.className = "song-result-copy";
    const heading = document.createElement("h3");
    heading.append(link(track.title, track.url));
    const artists = document.createElement("p");
    artists.className = "song-artists";
    track.artists.forEach((artist, index) => {
      if (index) artists.append(", ");
      artists.append(link(artist.name, artist.url));
    });
    const listen = link("Listen", track.url);
    listen.className = "text-link";
    copy.append(heading, artists, listen);
    result.replaceChildren(artwork, copy);
    if (musicCard) {
      const card = new URL(musicCard.href);
      card.searchParams.set("song", track.url.split("/").at(-1));
      musicCard.href = card;
      musicCard.hidden = false;
    }
    picker.dispatchEvent(new CustomEvent("song:draw", { detail: track }));
    button.textContent = "Pick another song";
    status.replaceChildren();
    const announcement = document.createElement("span");
    announcement.className = "sr-only";
    announcement.textContent = nameOf(track) + ". ";
    status.append(
      announcement,
      `${total} songs · Shuffled without repeats`,
    );
  }
  button.addEventListener("click", async () => {
    if (button.getAttribute("aria-disabled") === "true") return;
    button.setAttribute("aria-disabled", "true");
    try {
      if (!draw) {
        status.textContent = "Loading songs…";
        const tracks = await loadSongLibrary();
        total = tracks.length;
        draw = createSongDraw(tracks);
      }
      const track = draw();
      showTrack(track, remember(track));
    } catch {
      status.textContent = "The songs couldn’t load. Please try again.";
      button.textContent = "Try again";
    } finally {
      button.removeAttribute("aria-disabled");
    }
  });
}
