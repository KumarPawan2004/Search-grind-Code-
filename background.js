// State Variables
let state = "IDLE"; 
let currentCount = 0;
let targetCount = 30;
let delaySeconds = 10; // Slower is better for points
let searchTabId = null;

const words = ["weather", "news", "finance", "sports", "tech", "recipe", "travel", "movies", "crypto", "gaming", "fitness", "history", "science", "math", "coding"];

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "START") {
    targetCount = request.settings.count;
    state = "RUNNING";
    currentCount = 0;
    processNextSearch();
  } 
  else if (request.action === "STOP") {
    state = "IDLE";
    if (searchTabId) chrome.tabs.remove(searchTabId).catch(() => {});
  }
  else if (request.action === "GET_STATUS") {
    sendResponse({ state, currentCount, targetCount });
  }
});

function getQuery() {
  const word1 = words[Math.floor(Math.random() * words.length)];
  const word2 = Math.floor(Math.random() * 1000); // Add number to make it unique
  return `${word1} ${word2}`;
}

async function processNextSearch() {
  if (state !== "RUNNING" || currentCount >= targetCount) {
    state = "IDLE";
    updatePopup();
    return;
  }

  try {
    const query = getQuery();

    // 1. Open Bing HOME PAGE (Not a search result URL)
    const tab = await chrome.tabs.create({ url: "https://www.bing.com", active: true });
    searchTabId = tab.id;

    // 2. Wait for page to fully load (4 seconds)
    await new Promise(r => setTimeout(r, 4000));

    // 3. INJECT SCRIPT: Find search bar and type
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: humanTypeAndSearch,
      args: [query]
    });

    // 4. Wait for the search results page to load and points to register (8 seconds)
    await new Promise(r => setTimeout(r, 8000));

    // 5. Close tab
    if (searchTabId) await chrome.tabs.remove(searchTabId).catch(() => {});

    // 6. Update Count & Wait for next loop
    currentCount++;
    updatePopup();
    
    // Random delay between searches to look natural
    const randomWait = Math.random() * 3000 + 2000;
    await new Promise(r => setTimeout(r, randomWait));

    processNextSearch(); // Loop

  } catch (error) {
    console.log("Error:", error);
    state = "IDLE";
    updatePopup();
  }
}

function updatePopup() {
    chrome.runtime.sendMessage({ action: "UPDATE_UI", state, currentCount }).catch(() => {});
}

// --- THIS RUNS INSIDE THE WEBPAGE ---
function humanTypeAndSearch(textToType) {
  // Bing's search input ID is usually 'sb_form_q'
  const input = document.getElementById('sb_form_q');
  const form = document.getElementById('sb_form');

  if (input) {
    // 1. Focus the box
    input.focus();
    
    // 2. Set the value (Simulating typing)
    input.value = textToType;
    
    // 3. Dispatch events so Bing "sees" the typing
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));

    // 4. Wait a split second, then submit
    setTimeout(() => {
        // Try clicking the search icon first (more natural)
        const searchBtn = document.getElementById('search_icon');
        if (searchBtn) {
            searchBtn.click();
        } else if (form) {
            form.submit(); // Fallback
        }
    }, 500);
  }
}