// DOM Elements
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const stopBtn = document.getElementById("stopBtn");
const statusText = document.getElementById("statusText");
const currentCountSpan = document.getElementById("currentCount");
const totalCountSpan = document.getElementById("totalCount");
const progressBar = document.getElementById("progressBar");
const targetInput = document.getElementById("targetSearches");
const delayInput = document.getElementById("searchDelay");

// 1. Initialize: Ask Background for current status (in case popup was closed)
chrome.runtime.sendMessage({ action: "GET_STATUS" }, (response) => {
  if (response) {
    updateUI(response.state, response.currentCount, response.targetCount);
  }
});

// 2. Listen for Live Updates from Background
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "UPDATE_UI") {
    // If running, we might not have the targetCount from background, so use input
    const target = parseInt(targetInput.value);
    updateUI(msg.state, msg.currentCount, target);
  }
});

// 3. UI Update Function
function updateUI(state, current, total) {
  // Update Text
  statusText.innerText = state;
  currentCountSpan.innerText = current;
  totalCountSpan.innerText = total || targetInput.value;
  
  // Update Progress Bar
  const percentage = Math.min(100, (current / (total || 1)) * 100);
  progressBar.style.width = percentage + "%";

  // Toggle Buttons
  if (state === "RUNNING") {
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    stopBtn.disabled = false;
    statusText.style.color = "#00d2ff"; // Blue
  } else if (state === "PAUSED") {
    startBtn.innerText = "Resume";
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    stopBtn.disabled = false;
    statusText.style.color = "#ffc107"; // Yellow
  } else {
    // IDLE
    startBtn.innerText = "Start";
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    stopBtn.disabled = true;
    statusText.style.color = "#fff"; // White
  }
}

// 4. Button Actions
startBtn.addEventListener("click", () => {
  const settings = {
    count: parseInt(targetInput.value),
    delay: parseInt(delayInput.value)
  };
  chrome.runtime.sendMessage({ action: "START", settings });
  updateUI("RUNNING", parseInt(currentCountSpan.innerText), settings.count);
});

pauseBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ action: "PAUSE" });
  updateUI("PAUSED", parseInt(currentCountSpan.innerText), parseInt(targetInput.value));
});

stopBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ action: "STOP" });
  updateUI("IDLE", 0, parseInt(targetInput.value));
});