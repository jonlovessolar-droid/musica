const tracks = [
  { title: "Movin’ & Groovin’", src: "./public/audio/movin-and-groovin.mp3" },
  { title: "409 — PreClean", src: "./public/audio/409-preclean-dj-extended-mix.mp3" },
  { title: "Beach Holiday Nights", src: "./public/audio/beach-holiday-nights.mp3" },
].sort((a, b) => a.src.localeCompare(b.src, "en", { numeric: true, sensitivity: "base" }));

const audio = document.querySelector("#audio-player");
const trackButtons = [...document.querySelectorAll("[data-track]")];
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
const miniModeLabel = document.querySelector("#mini-mode-label");
const miniMuteButton = document.querySelector("#mini-mute");
const miniMuteLabel = document.querySelector("#mini-mute-label");
const muteButton = document.querySelector("#mute-button");
const muteLabel = document.querySelector("#mute-label");
const status = document.querySelector("#player-status");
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
  miniModeButton.title = shuffleMode ? "Shuffle playback" : "Sequential playback";
  miniModeLabel.textContent = shuffleMode ? "SHUF" : "SEQ";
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

trackButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const index = Number(button.dataset.track);
    if (index !== selectedTrack) shuffleQueue = [];
    playTrack(index);
  });
});

function togglePlayback() {
  playTrack(selectedTrack < 0 ? 0 : selectedTrack);
}

function playNextTrack() {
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
playTrack(0);
