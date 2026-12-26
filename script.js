const audio = document.querySelector("#audio-player");
const trackList = document.querySelector("#track-list");
const panel = document.querySelector(".player-panel");
const miniPlayer = document.querySelector(".mini-player");
const nowPlaying = document.querySelector("#now-playing");
const miniTrackTitle = document.querySelector("#mini-track-title");
const miniTrackPosition = document.querySelector("#mini-track-position");
const currentTime = document.querySelector("#current-time");
const duration = document.querySelector("#duration");
const seekSlider = document.querySelector("#seek-slider");
const mainPlayButton = document.querySelector("#main-play");
const miniPlayButton = document.querySelector("#mini-play");
const miniNextButton = document.querySelector("#mini-next");
const miniModeButton = document.querySelector("#mini-mode");
const miniMuteButton = document.querySelector("#mini-mute");
const miniMuteLabel = document.querySelector("#mini-mute-label");
const muteButton = document.querySelector("#mute-button");
const muteLabel = document.querySelector("#mute-label");
const status = document.querySelector("#player-status");
let tracks = [];
let trackButtons = [];
let selectedTrack = -1;
let shuffleMode = false;
let shuffleQueue = [];
let seeking = false;
audio.muted = true;

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function showTrackMessage(message) {
  const notice = document.createElement("p");
  notice.className = "track-loading";
  notice.textContent = message;
  trackList.replaceChildren(notice);
}

function renderTrackList() {
  const artwork = ["art-gold", "art-night", "art-teal"];
  const cards = document.createDocumentFragment();
  trackButtons = [];

  tracks.forEach((track, index) => {
    const card = document.createElement("article");
    card.className = index === 0 ? "track-card track-card-featured" : "track-card";

    const number = document.createElement("div");
    number.className = "track-number";
    number.textContent = String(index + 1).padStart(2, "0");

    const art = document.createElement("div");
    art.className = `track-art ${artwork[index % artwork.length]}`;
    art.setAttribute("aria-hidden", "true");
    for (const [className, text] of [
      ["art-sun", ""],
      ["art-ring", ""],
      ["art-label", `DJ / ${String(index + 1).padStart(2, "0")}`],
    ]) {
      const detail = document.createElement("span");
      detail.className = className;
      detail.textContent = text;
      art.append(detail);
    }

    const info = document.createElement("div");
    info.className = "track-info";
    const tag = document.createElement("span");
    tag.className = "track-tag";
    tag.textContent = /mix/i.test(track.filename) ? "EXTENDED MIX" : "STUDIO PREVIEW";
    const title = document.createElement("h3");
    title.textContent = track.title;
    const attribution = document.createElement("p");
    attribution.textContent = "Digital Jon · Audio preview";
    info.append(tag, title, attribution);

    const button = document.createElement("button");
    button.className = "play-button";
    button.type = "button";
    button.dataset.track = String(index);
    button.setAttribute("aria-label", `Play ${track.title} preview`);
    const icon = document.createElement("span");
    icon.className = "play-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "▶";
    button.append(icon);
    button.addEventListener("click", () => {
      if (index !== selectedTrack) shuffleQueue = [];
      playTrack(index);
    });

    card.append(number, art, info, button);
    cards.append(card);
    trackButtons.push(button);
  });

  trackList.replaceChildren(cards);
}

async function loadTracks() {
  status.textContent = "Refreshing the audio library…";
  miniTrackPosition.textContent = "Refreshing available tracks…";

  try {
    const response = await fetch(`./public/audio/manifest.json?refresh=${Date.now()}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Audio manifest request failed (${response.status})`);

    const manifest = await response.json();
    const validManifest = Array.isArray(manifest) && manifest.every((track) =>
      track
      && typeof track.filename === "string"
      && track.filename.toLowerCase().endsWith(".mp3")
      && typeof track.title === "string"
      && track.src === `./public/audio/${encodeURIComponent(track.filename)}`);
    if (!validManifest) throw new Error("Audio manifest has an invalid format");

    tracks = manifest.sort((a, b) =>
      a.filename.localeCompare(b.filename, "en", { numeric: true, sensitivity: "base" }));
    selectedTrack = -1;
    shuffleQueue = [];

    if (tracks.length === 0) {
      showTrackMessage("No MP3 files were found in public/audio.");
      miniTrackTitle.textContent = "No tracks available";
      miniTrackPosition.textContent = "Add MP3 files to public/audio";
      status.textContent = "No MP3 files were found in the audio library.";
      return;
    }

    renderTrackList();
    updatePlaybackMode();
    await playTrack(0);
  } catch (error) {
    showTrackMessage("Could not refresh tracks. Reload the page to try again.");
    miniTrackTitle.textContent = "Audio library unavailable";
    miniTrackPosition.textContent = "Reload to retry";
    status.textContent = "Could not refresh the audio library.";
    console.error("Unable to load the audio library:", error);
  }
}

function updatePlaybackState() {
  const playing = !audio.paused && !audio.ended;
  panel.classList.toggle("is-playing", playing);
  miniPlayer.classList.toggle("is-playing", playing);
  mainPlayButton.setAttribute("aria-label", playing ? "Pause preview" : "Play preview");
  mainPlayButton.querySelector("span").textContent = playing ? "Ⅱ" : "▶";
  miniPlayButton.setAttribute("aria-label", playing ? "Pause playlist" : "Play playlist");
  miniPlayButton.querySelector("span").textContent = playing ? "Ⅱ" : "▶";
  trackButtons.forEach((button, index) => {
    const isSelected = index === selectedTrack;
    button.classList.toggle("is-playing", isSelected && playing);
    button.closest(".track-card").classList.toggle("is-playing", isSelected && playing);
    button.setAttribute("aria-label", `${isSelected && playing ? "Pause" : "Play"} ${tracks[index].title} preview`);
    button.querySelector(".play-icon").textContent = isSelected && playing ? "Ⅱ" : "▶";
  });
}

function updateMuteState() {
  const soundOn = !audio.muted;
  muteButton.setAttribute("aria-pressed", String(audio.muted));
  muteLabel.textContent = soundOn ? "SOUND ON" : "SOUND OFF";
  miniMuteButton.setAttribute("aria-label", soundOn ? "Mute playback" : "Turn sound on");
  miniMuteLabel.textContent = soundOn ? "SOUND ON" : "MUTED";
}

function updatePlaybackMode() {
  miniModeButton.setAttribute("aria-pressed", String(shuffleMode));
  miniModeButton.setAttribute("aria-label", `Playback mode: ${shuffleMode ? "shuffle" : "sequential"}`);
  miniModeButton.title = shuffleMode ? "Shuffle playback" : "Sequential playback";
  if (selectedTrack >= 0) {
    miniTrackPosition.textContent = `track ${selectedTrack + 1} of ${tracks.length} · ${shuffleMode ? "shuffle" : "sequential"}`;
  }
}

async function playTrack(index) {
  if (!Number.isInteger(index) || !tracks[index]) return;

  if (selectedTrack !== index) {
    selectedTrack = index;
    audio.src = tracks[index].src;
    audio.load();
    nowPlaying.textContent = tracks[index].title;
    miniTrackTitle.textContent = tracks[index].title;
    miniTrackPosition.textContent = `track ${index + 1} of ${tracks.length} · ${shuffleMode ? "shuffle" : "sequential"}`;
    currentTime.textContent = "0:00";
    duration.textContent = "0:00";
    seekSlider.value = "0";
  }

  if (audio.paused) {
    try {
      await audio.play();
      status.textContent = `Now playing ${tracks[index].title}.`;
    } catch (error) {
      status.textContent = "Automatic playback may be blocked. Press play to try again.";
      console.error("Audio preview failed to play:", error);
    }
  } else {
    audio.pause();
    status.textContent = "Preview paused.";
  }
  updatePlaybackState();
}

function togglePlayback() {
  if (tracks.length === 0) {
    status.textContent = "The audio library is still loading.";
    return;
  }
  playTrack(selectedTrack < 0 ? 0 : selectedTrack);
}

function playNextTrack() {
  if (tracks.length === 0) return;
  if (tracks.length === 1) {
    if (audio.paused) {
      playTrack(0);
    } else {
      audio.currentTime = 0;
    }
    return;
  }

  if (shuffleMode && shuffleQueue.length === 0) {
    shuffleQueue = tracks.map((_, index) => index).filter((index) => index !== selectedTrack);
    for (let index = shuffleQueue.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [shuffleQueue[index], shuffleQueue[randomIndex]] = [shuffleQueue[randomIndex], shuffleQueue[index]];
    }
  }

  const nextIndex = shuffleMode
    ? shuffleQueue.shift()
    : (selectedTrack + 1) % tracks.length;
  playTrack(nextIndex);
}

mainPlayButton.addEventListener("click", togglePlayback);
miniPlayButton.addEventListener("click", togglePlayback);
miniNextButton.addEventListener("click", playNextTrack);
miniModeButton.addEventListener("click", () => {
  shuffleMode = !shuffleMode;
  shuffleQueue = [];
  updatePlaybackMode();
  status.textContent = shuffleMode ? "Shuffle playback enabled." : "Sequential playback enabled.";
});

muteButton.addEventListener("click", () => {
  audio.muted = !audio.muted;
  updateMuteState();
  status.textContent = audio.muted ? "Preview muted." : "Preview sound on.";
});

miniMuteButton.addEventListener("click", () => {
  audio.muted = !audio.muted;
  updateMuteState();
  status.textContent = audio.muted ? "Preview muted." : "Preview sound on.";
});

audio.addEventListener("timeupdate", () => {
  currentTime.textContent = formatTime(audio.currentTime);
  if (!seeking && Number.isFinite(audio.duration) && audio.duration > 0) {
    seekSlider.value = String((audio.currentTime / audio.duration) * 100);
  }
});

audio.addEventListener("loadedmetadata", () => {
  duration.textContent = formatTime(audio.duration);
});

audio.addEventListener("play", updatePlaybackState);
audio.addEventListener("pause", updatePlaybackState);
audio.addEventListener("ended", () => {
  playNextTrack();
});
audio.addEventListener("error", () => {
  status.textContent = "This preview could not be loaded.";
  updatePlaybackState();
});

seekSlider.addEventListener("input", () => {
  seeking = true;
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    currentTime.textContent = formatTime((Number(seekSlider.value) / 100) * audio.duration);
  }
});

seekSlider.addEventListener("change", () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = (Number(seekSlider.value) / 100) * audio.duration;
  }
  seeking = false;
});

updateMuteState();
updatePlaybackMode();
loadTracks();
