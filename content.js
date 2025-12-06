/**
 * MasterClass Dual Subtitles Extension
 * Displays two subtitle tracks simultaneously
 */

(function() {
  'use strict';

  // Configuration
  let config = {
    enabled: true,
    primaryLang: 'en',
    secondaryLang: 'zh',
    fontSize: 'medium',
    opacity: 0.9
  };

  // State
  let videoElement = null;
  let subtitleContainer = null;
  let primaryTrack = null;
  let secondaryTrack = null;
  let availableTracks = [];
  let observer = null;
  let subtitleHiderObserver = null;
  let trackModeInterval = null;

  // Load saved configuration
  function loadConfig() {
    chrome.storage.sync.get(['dualSubConfig'], (result) => {
      if (result.dualSubConfig) {
        config = { ...config, ...result.dualSubConfig };
        updateSubtitleDisplay();
      }
    });
  }

  // Save configuration
  function saveConfig() {
    chrome.storage.sync.set({ dualSubConfig: config });
  }

  // Create subtitle container for BOTH languages
  function createSubtitleContainer() {
    if (subtitleContainer) {
      subtitleContainer.remove();
    }

    subtitleContainer = document.createElement('div');
    subtitleContainer.id = 'dual-subtitle-container';
    subtitleContainer.innerHTML = `
      <div id="dual-sub-primary" class="dual-subtitle primary"></div>
      <div id="dual-sub-secondary" class="dual-subtitle secondary"></div>
    `;
    
    return subtitleContainer;
  }

  // Find video element on MasterClass
  function findVideoElement() {
    const video = document.querySelector('video');
    return video;
  }

  // Get available text tracks
  function getAvailableTracks() {
    if (!videoElement) return [];
    
    const tracks = [];
    const textTracks = videoElement.textTracks;
    
    for (let i = 0; i < textTracks.length; i++) {
      const track = textTracks[i];
      if (track.kind === 'subtitles' || track.kind === 'captions') {
        tracks.push({
          index: i,
          label: track.label,
          language: track.language,
          track: track
        });
      }
    }
    
    return tracks;
  }

  // Find track by language code
  function findTrackByLanguage(langCode) {
    if (!langCode) return null;
    
    const normalizedCode = langCode.toLowerCase();
    
    // Try exact match first
    let track = availableTracks.find(t => 
      t.language.toLowerCase() === normalizedCode
    );
    
    // Try partial match (e.g., 'en' matches 'en-US')
    if (!track) {
      track = availableTracks.find(t => 
        t.language.toLowerCase().startsWith(normalizedCode) ||
        normalizedCode.startsWith(t.language.toLowerCase())
      );
    }
    
    // Try matching by label
    if (!track) {
      const langNames = {
        'en': ['english', 'eng'],
        'zh': ['chinese', 'chi', '中文', '简体', '繁体', 'mandarin'],
        'es': ['spanish', 'español', 'spa'],
        'fr': ['french', 'français', 'fra'],
        'de': ['german', 'deutsch', 'deu'],
        'ja': ['japanese', '日本語', 'jpn'],
        'ko': ['korean', '한국어', 'kor'],
        'pt': ['portuguese', 'português', 'por'],
        'it': ['italian', 'italiano', 'ita'],
        'ru': ['russian', 'русский', 'rus']
      };
      
      const names = langNames[normalizedCode] || [];
      track = availableTracks.find(t => 
        names.some(name => t.label.toLowerCase().includes(name))
      );
    }
    
    return track;
  }

  // Hide ALL native subtitles
  function hideNativeSubtitles() {
    // Inject CSS to hide native subtitle container used by MasterClass
    let style = document.getElementById('dual-sub-hide-native');
    if (!style) {
      style = document.createElement('style');
      style.id = 'dual-sub-hide-native';
      document.head.appendChild(style);
    }
    
    // CSS to hide all possible subtitle elements including MasterClass-specific ones
    style.textContent = `
      /* ======= MasterClass Specific Selectors ======= */
      /* Main MasterClass subtitle container */
      .mc-video--text-track,
      div.mc-video--text-track,
      [class*="mc-video--text-track"],
      
      /* MasterClass caption text element */
      [data-testid="video-caption"],
      span[data-testid="video-caption"],
      
      /* Any parent containers that might show captions */
      .mc-video--text-track > div,
      .mc-video--text-track span,
      
      /* ======= Generic Video Player Selectors ======= */
      /* Hide Video.js text tracks */
      .vjs-text-track-display,
      .video-js .vjs-text-track-display,
      .vjs-text-track-cue,
      
      /* Hide HTML5 video cues */
      video::cue,
      video::cue-region,
      
      /* Hide common subtitle class names */
      .captions-text,
      .caption-window,
      .jw-text-track-display,
      .jw-captions,
      
      /* Additional fallback selectors */
      .subtitle-container,
      .subtitles-container,
      .cc-container {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }
      
      /* Keep our subtitles visible */
      #dual-subtitle-container,
      #dual-subtitle-container .dual-subtitle {
        display: flex !important;
        visibility: visible !important;
        opacity: 1 !important;
      }
      
      #dual-subtitle-container .dual-subtitle:empty {
        display: none !important;
      }
    `;
    
    // Also directly hide any existing MasterClass subtitle elements
    const mcSubtitles = document.querySelectorAll('.mc-video--text-track, [data-testid="video-caption"]');
    mcSubtitles.forEach(el => {
      el.style.setProperty('display', 'none', 'important');
      el.style.setProperty('visibility', 'hidden', 'important');
      el.style.setProperty('opacity', '0', 'important');
    });
    
    // Set up an observer to hide MasterClass subtitles as they appear/change
    if (subtitleHiderObserver) {
      subtitleHiderObserver.disconnect();
    }
    
    subtitleHiderObserver = new MutationObserver((mutations) => {
      // Only process if our extension is enabled
      if (!config.enabled) return;
      
      // Find and hide any MasterClass subtitle elements
      const mcSubtitles = document.querySelectorAll('.mc-video--text-track, [data-testid="video-caption"]');
      mcSubtitles.forEach(el => {
        if (el.style.display !== 'none') {
          el.style.setProperty('display', 'none', 'important');
          el.style.setProperty('visibility', 'hidden', 'important');
          el.style.setProperty('opacity', '0', 'important');
        }
      });
    });
    
    // Observe the video container for subtitle changes
    const videoContainer = videoElement?.parentElement?.parentElement || document.body;
    subtitleHiderObserver.observe(videoContainer, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  // Set up track cue change listeners for BOTH languages
  function setupTrackListeners() {
    // Hide all native subtitle display
    hideNativeSubtitles();

    // Find and set up PRIMARY track
    const primaryInfo = findTrackByLanguage(config.primaryLang);
    if (primaryInfo) {
      primaryTrack = primaryInfo.track;
      // Use 'showing' mode to ensure cue events fire, but CSS hides the native display
      primaryTrack.mode = 'showing';
      primaryTrack.addEventListener('cuechange', onPrimaryCueChange);
      console.log('[Dual Subtitles] Primary track set up:', primaryInfo.label);
    }

    // Find and set up SECONDARY track
    const secondaryInfo = findTrackByLanguage(config.secondaryLang);
    if (secondaryInfo) {
      secondaryTrack = secondaryInfo.track;
      // Use 'showing' mode to ensure cue events fire, but CSS hides the native display
      secondaryTrack.mode = 'showing';
      secondaryTrack.addEventListener('cuechange', onSecondaryCueChange);
      console.log('[Dual Subtitles] Secondary track set up:', secondaryInfo.label);
    }
    
    // Ensure tracks stay in 'showing' mode (MasterClass might try to change them)
    if (trackModeInterval) {
      clearInterval(trackModeInterval);
    }
    trackModeInterval = setInterval(() => {
      if (config.enabled) {
        if (primaryTrack && primaryTrack.mode !== 'showing') {
          primaryTrack.mode = 'showing';
        }
        if (secondaryTrack && secondaryTrack.mode !== 'showing') {
          secondaryTrack.mode = 'showing';
        }
      }
    }, 1000);  // Check every 1 second instead of 500ms
  }

  // Handle PRIMARY track cue changes
  function onPrimaryCueChange() {
    if (!config.enabled) return;
    
    const primaryDiv = document.getElementById('dual-sub-primary');
    if (!primaryDiv || !primaryTrack) return;
    
    const cues = primaryTrack.activeCues;
    if (cues && cues.length > 0) {
      const text = Array.from(cues).map(cue => cue.text.replace(/\n/g, ' ')).join(' ');
      primaryDiv.innerHTML = formatSubtitleText(text);
      primaryDiv.style.display = 'block';
    } else {
      primaryDiv.innerHTML = '';
      primaryDiv.style.display = 'none';
    }
  }

  // Handle SECONDARY track cue changes
  function onSecondaryCueChange() {
    if (!config.enabled) return;
    
    const secondaryDiv = document.getElementById('dual-sub-secondary');
    if (!secondaryDiv || !secondaryTrack) return;
    
    const cues = secondaryTrack.activeCues;
    if (cues && cues.length > 0) {
      const text = Array.from(cues).map(cue => cue.text.replace(/\n/g, ' ')).join(' ');
      secondaryDiv.innerHTML = formatSubtitleText(text);
      secondaryDiv.style.display = 'block';
    } else {
      secondaryDiv.innerHTML = '';
      secondaryDiv.style.display = 'none';
    }
  }

  // Format subtitle text
  function formatSubtitleText(text) {
    return text
      .replace(/<[^>]*>/g, '')  // Remove HTML tags
      .replace(/\n/g, ' ')      // Convert newlines to spaces
      .replace(/\s+/g, ' ')     // Collapse multiple spaces
      .trim();
  }

  // Update subtitle display based on config
  function updateSubtitleDisplay() {
    if (!subtitleContainer) return;

    const primaryDiv = document.getElementById('dual-sub-primary');
    const secondaryDiv = document.getElementById('dual-sub-secondary');
    
    if (!primaryDiv || !secondaryDiv) return;

    // Apply font size
    const fontSizes = {
      small: '18px',
      medium: '24px',
      large: '28px',
      xlarge: '34px'
    };
    const fontSize = fontSizes[config.fontSize] || '20px';
    primaryDiv.style.fontSize = fontSize;
    secondaryDiv.style.fontSize = fontSize;

    // Apply opacity
    subtitleContainer.style.opacity = config.opacity;

    // Show/hide based on enabled state
    subtitleContainer.style.display = config.enabled ? 'flex' : 'none';
  }

  // Attach subtitle container to video
  function attachToVideo() {
    if (!videoElement) return;

    // Find the video container
    let videoContainer = videoElement.parentElement;
    
    // Look for a suitable container that has position relative/absolute
    while (videoContainer && videoContainer !== document.body) {
      const style = window.getComputedStyle(videoContainer);
      if (style.position === 'relative' || style.position === 'absolute') {
        break;
      }
      videoContainer = videoContainer.parentElement;
    }

    if (!videoContainer || videoContainer === document.body) {
      videoContainer = videoElement.parentElement;
      videoContainer.style.position = 'relative';
    }

    createSubtitleContainer();
    videoContainer.appendChild(subtitleContainer);
    updateSubtitleDisplay();
  }

  // Initialize the extension
  function initialize() {
    console.log('[Dual Subtitles] Initializing...');
    
    videoElement = findVideoElement();
    
    if (!videoElement) {
      console.log('[Dual Subtitles] No video found, will retry...');
      return false;
    }

    console.log('[Dual Subtitles] Video found');
    
    // Wait for tracks to be available
    const checkTracks = () => {
      availableTracks = getAvailableTracks();
      
      if (availableTracks.length >= 2) {
        console.log('[Dual Subtitles] Found tracks:', availableTracks.map(t => t.label));
        attachToVideo();
        setupTrackListeners();
        sendTracksToPopup();
        return true;
      }
      return false;
    };

    if (checkTracks()) return true;

    // Listen for tracks being added
    videoElement.textTracks.addEventListener('addtrack', () => {
      setTimeout(checkTracks, 500);
    });

    // Also poll for a bit
    let attempts = 0;
    const pollInterval = setInterval(() => {
      if (checkTracks() || attempts++ > 20) {
        clearInterval(pollInterval);
      }
    }, 1000);

    return true;
  }

  // Send available tracks to popup
  function sendTracksToPopup() {
    chrome.runtime.sendMessage({
      type: 'tracksAvailable',
      tracks: availableTracks.map(t => ({
        label: t.label,
        language: t.language
      }))
    });
  }

  // Handle messages from popup
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'getConfig') {
      sendResponse({
        config: config,
        tracks: availableTracks.map(t => ({
          label: t.label,
          language: t.language
        }))
      });
    } else if (message.type === 'updateConfig') {
      const oldPrimary = config.primaryLang;
      const oldSecondary = config.secondaryLang;
      
      config = { ...config, ...message.config };
      saveConfig();
      
      // If languages changed, reinitialize tracks
      if (oldPrimary !== config.primaryLang || oldSecondary !== config.secondaryLang) {
        // Remove old listeners
        if (primaryTrack) {
          primaryTrack.removeEventListener('cuechange', onPrimaryCueChange);
        }
        if (secondaryTrack) {
          secondaryTrack.removeEventListener('cuechange', onSecondaryCueChange);
        }
        setupTrackListeners();
      }
      
      updateSubtitleDisplay();
      sendResponse({ success: true });
    } else if (message.type === 'toggle') {
      config.enabled = !config.enabled;
      saveConfig();
      updateSubtitleDisplay();
      sendResponse({ enabled: config.enabled });
    }
    return true;
  });

  // Watch for video player changes (SPA navigation)
  function watchForVideoChanges() {
    observer = new MutationObserver((mutations) => {
      const newVideo = findVideoElement();
      if (newVideo && newVideo !== videoElement) {
        console.log('[Dual Subtitles] New video detected');
        videoElement = newVideo;
        initialize();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // Start the extension
  function start() {
    loadConfig();
    
    // Try to initialize immediately
    if (!initialize()) {
      // If no video yet, wait and retry
      const retryInterval = setInterval(() => {
        if (initialize()) {
          clearInterval(retryInterval);
        }
      }, 2000);
      
      // Stop retrying after 30 seconds
      setTimeout(() => clearInterval(retryInterval), 30000);
    }
    
    // Watch for SPA navigation
    watchForVideoChanges();
  }

  // Wait for page to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

})();
