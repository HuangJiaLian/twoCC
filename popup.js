/**
 * Popup script for Dual Subtitles extension
 */

// Common language options (fallback when no tracks detected)
const defaultLanguages = [
  { language: 'en', label: 'English' },
  { language: 'zh', label: 'Chinese (中文)' },
  { language: 'es', label: 'Spanish (Español)' },
  { language: 'fr', label: 'French (Français)' },
  { language: 'de', label: 'German (Deutsch)' },
  { language: 'ja', label: 'Japanese (日本語)' },
  { language: 'ko', label: 'Korean (한국어)' },
  { language: 'pt', label: 'Portuguese (Português)' },
  { language: 'it', label: 'Italian (Italiano)' },
  { language: 'ru', label: 'Russian (Русский)' }
];

let currentConfig = {
  enabled: true,
  primaryLang: 'en',
  secondaryLang: 'zh',
  fontSize: 'medium',
  opacity: 0.9
};

let availableTracks = [];

// DOM Elements
const toggle = document.getElementById('toggle');
const primaryLangSelect = document.getElementById('primaryLang');
const secondaryLangSelect = document.getElementById('secondaryLang');
const swapBtn = document.getElementById('swapBtn');
const fontSizeSelect = document.getElementById('fontSize');
const opacitySlider = document.getElementById('opacity');
const opacityValue = document.getElementById('opacityValue');
const statusDiv = document.getElementById('status');
const contentDiv = document.getElementById('content');
const noTracksDiv = document.getElementById('noTracks');

// Initialize popup
async function init() {
  try {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab.url?.includes('masterclass.com')) {
      showStatus('Please navigate to masterclass.com', 'error');
      noTracksDiv.style.display = 'block';
      contentDiv.style.display = 'none';
      return;
    }

    // Request config from content script
    chrome.tabs.sendMessage(tab.id, { type: 'getConfig' }, (response) => {
      if (chrome.runtime.lastError) {
        console.log('Content script not ready:', chrome.runtime.lastError);
        // Load from storage as fallback
        loadFromStorage();
        populateLanguageSelects(defaultLanguages);
        return;
      }

      if (response) {
        currentConfig = { ...currentConfig, ...response.config };
        availableTracks = response.tracks || [];
        
        if (availableTracks.length > 0) {
          populateLanguageSelects(availableTracks);
          showStatus(`${availableTracks.length} subtitle tracks available`, 'success');
        } else {
          populateLanguageSelects(defaultLanguages);
          showStatus('Using default language options', '');
        }
        
        updateUI();
      }
    });
  } catch (err) {
    console.error('Init error:', err);
    loadFromStorage();
    populateLanguageSelects(defaultLanguages);
  }
}

// Load config from storage
function loadFromStorage() {
  chrome.storage.sync.get(['dualSubConfig'], (result) => {
    if (result.dualSubConfig) {
      currentConfig = { ...currentConfig, ...result.dualSubConfig };
      updateUI();
    }
  });
}

// Populate language select dropdowns
function populateLanguageSelects(tracks) {
  const languages = tracks.length > 0 ? tracks : defaultLanguages;
  
  primaryLangSelect.innerHTML = '';
  secondaryLangSelect.innerHTML = '';
  
  languages.forEach(track => {
    const option1 = document.createElement('option');
    option1.value = track.language;
    option1.textContent = track.label;
    primaryLangSelect.appendChild(option1);
    
    const option2 = document.createElement('option');
    option2.value = track.language;
    option2.textContent = track.label;
    secondaryLangSelect.appendChild(option2);
  });
  
  // Set current values
  primaryLangSelect.value = currentConfig.primaryLang;
  secondaryLangSelect.value = currentConfig.secondaryLang;
  
  // If values don't exist in options, select first/second
  if (!primaryLangSelect.value && languages.length > 0) {
    primaryLangSelect.value = languages[0].language;
    currentConfig.primaryLang = languages[0].language;
  }
  if (!secondaryLangSelect.value && languages.length > 1) {
    secondaryLangSelect.value = languages[1].language;
    currentConfig.secondaryLang = languages[1].language;
  }
}

// Update UI to reflect current config
function updateUI() {
  toggle.classList.toggle('active', currentConfig.enabled);
  fontSizeSelect.value = currentConfig.fontSize;
  opacitySlider.value = currentConfig.opacity;
  opacityValue.textContent = Math.round(currentConfig.opacity * 100) + '%';
  
  if (primaryLangSelect.querySelector(`option[value="${currentConfig.primaryLang}"]`)) {
    primaryLangSelect.value = currentConfig.primaryLang;
  }
  if (secondaryLangSelect.querySelector(`option[value="${currentConfig.secondaryLang}"]`)) {
    secondaryLangSelect.value = currentConfig.secondaryLang;
  }
}

// Send config update to content script
async function sendConfigUpdate() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (tab?.url?.includes('masterclass.com')) {
    chrome.tabs.sendMessage(tab.id, { 
      type: 'updateConfig', 
      config: currentConfig 
    }, (response) => {
      if (chrome.runtime.lastError) {
        // Save to storage anyway
        chrome.storage.sync.set({ dualSubConfig: currentConfig });
      }
    });
  } else {
    // Just save to storage
    chrome.storage.sync.set({ dualSubConfig: currentConfig });
  }
}

// Show status message
function showStatus(message, type) {
  statusDiv.textContent = message;
  statusDiv.className = 'status ' + (type || '');
  
  if (type === 'success') {
    setTimeout(() => {
      statusDiv.textContent = '';
    }, 3000);
  }
}

// Event Listeners
toggle.addEventListener('click', async () => {
  currentConfig.enabled = !currentConfig.enabled;
  toggle.classList.toggle('active', currentConfig.enabled);
  await sendConfigUpdate();
  showStatus(currentConfig.enabled ? 'Subtitles enabled' : 'Subtitles disabled', 'success');
});

primaryLangSelect.addEventListener('change', async () => {
  currentConfig.primaryLang = primaryLangSelect.value;
  await sendConfigUpdate();
  showStatus('Primary language updated', 'success');
});

secondaryLangSelect.addEventListener('change', async () => {
  currentConfig.secondaryLang = secondaryLangSelect.value;
  await sendConfigUpdate();
  showStatus('Secondary language updated', 'success');
});

swapBtn.addEventListener('click', async () => {
  const temp = currentConfig.primaryLang;
  currentConfig.primaryLang = currentConfig.secondaryLang;
  currentConfig.secondaryLang = temp;
  
  primaryLangSelect.value = currentConfig.primaryLang;
  secondaryLangSelect.value = currentConfig.secondaryLang;
  
  await sendConfigUpdate();
  showStatus('Languages swapped', 'success');
});

fontSizeSelect.addEventListener('change', async () => {
  currentConfig.fontSize = fontSizeSelect.value;
  await sendConfigUpdate();
});

opacitySlider.addEventListener('input', () => {
  opacityValue.textContent = Math.round(opacitySlider.value * 100) + '%';
});

opacitySlider.addEventListener('change', async () => {
  currentConfig.opacity = parseFloat(opacitySlider.value);
  await sendConfigUpdate();
});

// Initialize
init();
