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
const nextTrackButton = document.querySelector("#player-next");
const playerShuffleButton = document.querySelector("#player-shuffle");
const volumeSlider = document.querySelector("#volume-slider");
const volumeLevel = document.querySelector("#volume-level");
const trackMetadata = document.querySelector("#track-metadata");
const playerDisplay = document.querySelector(".player-display");
const visualizationToggle = document.querySelector("#visualization-toggle");
const visualizationLabel = document.querySelector("#visualization-label");
const status = document.querySelector("#player-status");
const radioScreenImage = document.querySelector("#radio-screen-image");
const waveformBars = [...document.querySelectorAll(".waveform > i")];
const miniWaveLine = document.querySelector(".mini-wave-line");
const playerWaveLine = document.querySelector("#player-wave-line");
const radioScreenImages = [
  "cowboy jon 400.png",
  "cowboyjon-face.jpeg",
  "me and emira.jpg",
  "studio.jpg",
  "thinker b and w.jpg",
  "vegas.jpg",
];
let tracks = [];
let trackButtons = [];
let selectedTrack = -1;
let shuffleMode = false;
let shuffleQueue = [];
let seeking = false;
let audioContext;
let analyser;
let frequencyData;
let timeDomainData;
let visualizationFrame = 0;
let radioScreenImageIndex = 0;
let lastVolume = audio.volume;
const visualizationModes = [
  { id: "bars", label: "Frequency bars" },
  { id: "wave", label: "Audio waveform" },
  { id: "mirror", label: "Mirrored spectrum" },
  { id: "pulse", label: "Pulse" },
  { id: "spectrum", label: "Spectrum" },
];
let visualizationModeIndex = 0;
const mutePreference = document.cookie.match(/(?:^|;\s*)player-muted=(true|false)(?:;|$)/);
audio.muted = mutePreference ? mutePreference[1] === "true" : false;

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
    miniTrackPosition.textContent = `${tracks.length} tracks available · sequential`;
    status.textContent = "Audio library ready. Press play or choose a track to begin.";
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
  volumeSlider.value = String(Math.round(audio.volume * 100));
  volumeLevel.value = `${Math.round(audio.volume * 100)}%`;
}

function toggleMute() {
  if (audio.muted && audio.volume === 0) audio.volume = lastVolume || 1;
  audio.muted = !audio.muted;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `player-muted=${audio.muted}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
  updateMuteState();
  status.textContent = audio.muted ? "Preview muted." : "Preview sound on.";
}

function initializeAudioVisualization() {
  if (!analyser) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    try {
      audioContext = new AudioContextClass();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      const source = audioContext.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(audioContext.destination);
      frequencyData = new Uint8Array(analyser.frequencyBinCount);
      timeDomainData = new Uint8Array(analyser.fftSize);
    } catch (error) {
      console.error("Could not initialize the audio visualizer:", error);
      analyser = null;
      return false;
    }
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.error("Could not resume the audio visualizer:", error);
    });
  }
  return true;
}

function drawAudioVisualization() {
  if (!analyser || audio.paused || audio.ended) {
    visualizationFrame = 0;
    return;
  }

  analyser.getByteFrequencyData(frequencyData);
  analyser.getByteTimeDomainData(timeDomainData);
  const visualizationMode = visualizationModes[visualizationModeIndex].id;
  const averageLevel = frequencyData.reduce((total, value) => total + value, 0) / frequencyData.length / 255;

  waveformBars.forEach((bar, index) => {
    const ratio = waveformBars.length > 1 ? index / (waveformBars.length - 1) : 0;
    const mirroredRatio = Math.abs(ratio * 2 - 1);
    const bin = visualizationMode === "mirror"
      ? Math.floor(mirroredRatio * (frequencyData.length - 1))
      : visualizationMode === "spectrum"
        ? Math.floor(((10 ** ratio - 1) / 9) * (frequencyData.length - 1))
        : Math.floor(ratio * (frequencyData.length - 1));
    const measuredLevel = visualizationMode === "pulse" ? averageLevel : frequencyData[bin] / 255;
    const level = Math.max(0.08, measuredLevel * 2.2);
    bar.style.setProperty("--wave-level", String(Math.min(1, level)));
  });
  playerDisplay.style.setProperty("--pulse-level", String(averageLevel));

  miniWaveLine.setAttribute("d", createWaveformPath(timeDomainData, 144, 1440, 28, 14, 13));
  playerWaveLine.setAttribute("d", createWaveformPath(timeDomainData, 144, 1440, 35, 17.5, 16));
  visualizationFrame = requestAnimationFrame(drawAudioVisualization);
}

function createWaveformPath(samples, pointCount, width, height, center, amplitudeScale) {
  return Array.from({ length: pointCount }, (_, index) => {
    const sampleIndex = Math.floor((index / (pointCount - 1)) * (samples.length - 1));
    const amplitude = (samples[sampleIndex] - 128) / 128;
    const x = (index / (pointCount - 1)) * width;
    const y = Math.max(1, Math.min(height - 1, center - amplitude * amplitudeScale));
    return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");
}

function startAudioVisualization() {
  if (initializeAudioVisualization() && !visualizationFrame) {
    visualizationFrame = requestAnimationFrame(drawAudioVisualization);
  }
}

function stopAudioVisualization() {
  if (visualizationFrame) cancelAnimationFrame(visualizationFrame);
  visualizationFrame = 0;
  waveformBars.forEach((bar) => bar.style.setProperty("--wave-level", "0.08"));
  miniWaveLine.setAttribute("d", "M0 14 H1440");
  playerWaveLine.setAttribute("d", "M0 17.5 H1440");
}

function rotateRadioScreenImage() {
  radioScreenImageIndex = (radioScreenImageIndex + 1) % radioScreenImages.length;
  radioScreenImage.src = `./public/images/${encodeURIComponent(radioScreenImages[radioScreenImageIndex])}`;
}

function updatePlaybackMode() {
  miniModeButton.setAttribute("aria-pressed", String(shuffleMode));
  miniModeButton.setAttribute("aria-label", `Playback mode: ${shuffleMode ? "shuffle" : "sequential"}`);
  miniModeButton.title = shuffleMode ? "Shuffle playback" : "Sequential playback";
  playerShuffleButton.setAttribute("aria-pressed", String(shuffleMode));
  playerShuffleButton.setAttribute("aria-label", `${shuffleMode ? "Disable" : "Enable"} shuffle`);
  playerShuffleButton.title = `${shuffleMode ? "Disable" : "Enable"} shuffle`;
  if (selectedTrack >= 0) {
    miniTrackPosition.textContent = `track ${selectedTrack + 1} of ${tracks.length} · ${shuffleMode ? "shuffle" : "sequential"}`;
  }
}

function updateTrackMetadata() {
  if (selectedTrack < 0 || !tracks[selectedTrack]) {
    trackMetadata.textContent = "Digital Jon · MP3";
    return;
  }
  const track = tracks[selectedTrack];
  const trackLength = Number.isFinite(audio.duration) && audio.duration > 0
    ? ` · ${formatTime(audio.duration)}`
    : "";
  trackMetadata.textContent = `${track.title} · Digital Jon · MP3 · Track ${selectedTrack + 1} of ${tracks.length}${trackLength}`;
}

function updateVisualizationMode() {
  const mode = visualizationModes[visualizationModeIndex];
  playerDisplay.dataset.visualization = mode.id;
  visualizationLabel.textContent = mode.label.toUpperCase();
  visualizationToggle.setAttribute("aria-label", `Visualization: ${mode.label}. Activate to change.`);
  visualizationToggle.title = `Change visualization (currently ${mode.label})`;
}

function toggleShuffle() {
  shuffleMode = !shuffleMode;
  shuffleQueue = [];
  updatePlaybackMode();
  status.textContent = shuffleMode ? "Shuffle playback enabled." : "Sequential playback enabled.";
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
    updateTrackMetadata();
    currentTime.textContent = "0:00";
    duration.textContent = "0:00";
    seekSlider.value = "0";
  }

  if (audio.paused) {
    try {
      initializeAudioVisualization();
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
nextTrackButton.addEventListener("click", playNextTrack);
miniModeButton.addEventListener("click", toggleShuffle);
playerShuffleButton.addEventListener("click", toggleShuffle);
visualizationToggle.addEventListener("click", () => {
  visualizationModeIndex = (visualizationModeIndex + 1) % visualizationModes.length;
  updateVisualizationMode();
});
volumeSlider.addEventListener("input", () => {
  audio.volume = Number(volumeSlider.value) / 100;
  if (audio.volume > 0) lastVolume = audio.volume;
  audio.muted = audio.volume === 0;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `player-muted=${audio.muted}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
  updateMuteState();
});

muteButton.addEventListener("click", toggleMute);
miniMuteButton.addEventListener("click", toggleMute);

audio.addEventListener("timeupdate", () => {
  currentTime.textContent = formatTime(audio.currentTime);
  if (!seeking && Number.isFinite(audio.duration) && audio.duration > 0) {
    seekSlider.value = String((audio.currentTime / audio.duration) * 100);
  }
});

audio.addEventListener("loadedmetadata", () => {
  duration.textContent = formatTime(audio.duration);
  updateTrackMetadata();
});

audio.addEventListener("play", () => {
  updatePlaybackState();
  startAudioVisualization();
});
audio.addEventListener("pause", () => {
  updatePlaybackState();
  stopAudioVisualization();
});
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
updateVisualizationMode();
window.setInterval(rotateRadioScreenImage, 13000);
loadTracks();
