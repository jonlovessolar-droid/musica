const tracks = [
  { title: "Movin’ & Groovin’", src: "./public/audio/movin-and-groovin.mp3" },
  { title: "409 — PreClean", src: "./public/audio/409-preclean-dj-extended-mix.mp3" },
  { title: "Beach Holiday Nights", src: "./public/audio/beach-holiday-nights.mp3" },
];

const audio = document.querySelector("#audio-player");
const trackButtons = [...document.querySelectorAll("[data-track]")];
const panel = document.querySelector(".player-panel");
const nowPlaying = document.querySelector("#now-playing");
const currentTime = document.querySelector("#current-time");
const duration = document.querySelector("#duration");
const seekSlider = document.querySelector("#seek-slider");
const mainPlayButton = document.querySelector("#main-play");
const muteButton = document.querySelector("#mute-button");
const muteLabel = document.querySelector("#mute-label");
const status = document.querySelector("#player-status");
let selectedTrack = -1;
let seeking = false;

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function updatePlaybackState() {
  const playing = !audio.paused && !audio.ended;
  panel.classList.toggle("is-playing", playing);
  mainPlayButton.setAttribute("aria-label", playing ? "Pause preview" : "Play preview");
  mainPlayButton.querySelector("span").textContent = playing ? "Ⅱ" : "▶";
  trackButtons.forEach((button, index) => {
    const isSelected = index === selectedTrack;
    button.classList.toggle("is-playing", isSelected && playing);
    button.closest(".track-card").classList.toggle("is-playing", isSelected && playing);
    button.setAttribute("aria-label", `${isSelected && playing ? "Pause" : "Play"} ${tracks[index].title} preview`);
    button.querySelector(".play-icon").textContent = isSelected && playing ? "Ⅱ" : "▶";
  });
}

async function playTrack(index) {
  if (!Number.isInteger(index) || !tracks[index]) return;

  if (selectedTrack !== index) {
    selectedTrack = index;
    audio.src = tracks[index].src;
    audio.load();
    nowPlaying.textContent = tracks[index].title;
    currentTime.textContent = "0:00";
    duration.textContent = "0:00";
    seekSlider.value = "0";
  }

  if (audio.paused) {
    try {
      await audio.play();
      status.textContent = `Now playing ${tracks[index].title}.`;
    } catch (error) {
      status.textContent = "This preview could not be played. Try again in a moment.";
      console.error("Audio preview failed to play:", error);
    }
  } else {
    audio.pause();
    status.textContent = "Preview paused.";
  }
  updatePlaybackState();
}

trackButtons.forEach((button) => {
  button.addEventListener("click", () => playTrack(Number(button.dataset.track)));
});

mainPlayButton.addEventListener("click", () => {
  if (selectedTrack < 0) {
    status.textContent = "Choose a track from the list to start a preview.";
    return;
  }
  playTrack(selectedTrack);
});

muteButton.addEventListener("click", () => {
  audio.muted = !audio.muted;
  muteButton.setAttribute("aria-pressed", String(audio.muted));
  muteLabel.textContent = audio.muted ? "SOUND OFF" : "SOUND ON";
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
  status.textContent = "Preview finished. Choose another track to keep listening.";
  updatePlaybackState();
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
