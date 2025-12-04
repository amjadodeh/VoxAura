/* globals chrome */

/**
 * Live transcription display
 * Shows transcription text in center bottom of screen
 * Disappears after 7 seconds of no updates
 */

(function() {
  'use strict';

  let transcriptionTimeout = null;
  const HIDE_DELAY = 7000;

  function createTranscriptionOverlay() {
    const existing = document.getElementById('voxaura-transcription');
    if (existing) {
      existing.remove();
    }

    const overlay = document.createElement('div');
    overlay.id = 'voxaura-transcription';
    overlay.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 12px 24px;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      font-size: 16px;
      font-weight: 500;
      z-index: 999999;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.3s ease-in-out;
      max-width: 80%;
      text-align: center;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      word-wrap: break-word;
    `;
    document.body.appendChild(overlay);
    return overlay;
  }

  let transcriptionOverlay = null;

  function ensureOverlay() {
    if (!transcriptionOverlay || !document.body.contains(transcriptionOverlay)) {
      console.log('VoxAura Transcription: Creating overlay');
      transcriptionOverlay = createTranscriptionOverlay();
      console.log('VoxAura Transcription: Overlay created:', transcriptionOverlay);
      console.log('VoxAura Transcription: Overlay in DOM?', document.body.contains(transcriptionOverlay));
    }
    return transcriptionOverlay;
  }

  function showTranscription(text) {
    if (!text || !text.trim()) {
      console.log('VoxAura Transcription: showTranscription called with empty text');
      return;
    }

    console.log('VoxAura Transcription: showTranscription called with:', text);
    ensureOverlay();
    
    if (!transcriptionOverlay) {
      console.error('VoxAura Transcription: Overlay is null after ensureOverlay!');
      return;
    }

    if (transcriptionTimeout) {
      clearTimeout(transcriptionTimeout);
      transcriptionTimeout = null;
    }

    transcriptionOverlay.textContent = text;
    
    transcriptionOverlay.style.opacity = '1';
    transcriptionOverlay.style.display = 'block';
    transcriptionOverlay.style.visibility = 'visible';
    
    console.log('VoxAura Transcription: Overlay should be visible now. Element:', transcriptionOverlay);
    console.log('VoxAura Transcription: Overlay styles:', {
      opacity: transcriptionOverlay.style.opacity,
      display: transcriptionOverlay.style.display,
      visibility: transcriptionOverlay.style.visibility,
      zIndex: transcriptionOverlay.style.zIndex
    });

    transcriptionTimeout = setTimeout(() => {
      hideTranscription();
    }, HIDE_DELAY);
  }

  function hideTranscription() {
    if (transcriptionOverlay) {
      transcriptionOverlay.style.opacity = '0';
      setTimeout(() => {
        if (transcriptionOverlay) {
          transcriptionOverlay.style.display = 'none';
        }
      }, 300);
    }
    if (transcriptionTimeout) {
      clearTimeout(transcriptionTimeout);
      transcriptionTimeout = null;
    }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    console.log('VoxAura Transcription: Received message type:', message.type, 'text:', message.text?.substring(0, 50));
    if (message.type === 'transcription') {
      const text = message.text || '';
      console.log('VoxAura Transcription: Processing transcription:', text);
      if (text.trim()) {
        showTranscription(text);
        console.log('VoxAura Transcription: Displayed:', text);
      } else {
        hideTranscription();
      }
    }
    return true;
  });

  console.log('VoxAura Transcription: Content script loaded and listening for messages');

  if (document.body) {
    ensureOverlay();
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      ensureOverlay();
    });
  }

  const observer = new MutationObserver(() => {
    if (!document.getElementById('voxaura-transcription')) {
      ensureOverlay();
    }
  });

  if (document.body) {
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
  }
}());

