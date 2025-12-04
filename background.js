/* global chrome */

/**
 * VoxAura - Voice control for any website using Vosk (offline)
 * Continuously listens for commands without requiring a wake word
 * Use "shh" to toggle the extension on/off
 */

import MicrophonePermissions from "./microphone/microphone-permissions.js";
import CommandListener from "./microphone/command-listener.js";
import parser from "./intentEngine/parser.js";
import runner from "./intentEngine/runner.js";
import { STATES } from "./constants.js";

let commandListener = null;
let voskModel = null;
let voskRecognizer = null;
let isInitializing = false;
let isInitialized = false;
let isEnabled = true;

const MODEL_PATH = chrome.runtime.getURL(
  "public/models/vosk-model-small-en-us-0.15.zip"
);
const OFFLINE_SAMPLE_RATE = 16000;

const ICON_SIZES = [16, 32, 48, 128];
const getIconPath = (size) => `assets/icon${size}.png`;
const getIconURL = (size) => chrome.runtime.getURL(`assets/icon${size}.png`);

const loadEnabledState = async () => {
  return new Promise((resolve) => {
    chrome.storage.local.get(["enabled"], (result) => {
      isEnabled = result.enabled !== undefined ? result.enabled : true;
      resolve(isEnabled);
    });
  });
};

const saveEnabledState = async (enabled) => {
  return new Promise((resolve) => {
    chrome.storage.local.set({ enabled }, () => {
      isEnabled = enabled;
      resolve();
    });
  });
};

const convertIconToGrayscale = (imageData) => {
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
  }
  return imageData;
};

const setIconState = async (enabled) => {
  if (enabled) {
    chrome.browserAction.setIcon({
      path: {
        16: getIconPath(16),
        32: getIconPath(32),
        48: getIconPath(48),
        128: getIconPath(128),
      },
    });
  } else {
    const iconData = {};
    
    for (const size of ICON_SIZES) {
      try {
        const iconURL = getIconURL(size);
        const response = await fetch(iconURL);
        const blob = await response.blob();
        const imageBitmap = await createImageBitmap(blob);
        
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        
        ctx.drawImage(imageBitmap, 0, 0);
        
        const imageData = ctx.getImageData(0, 0, size, size);
        const grayscaleData = convertIconToGrayscale(imageData);
        ctx.putImageData(grayscaleData, 0, 0);
        
        iconData[size] = ctx.getImageData(0, 0, size, size);
      } catch (error) {
        console.error(`VoxAura: Error processing icon ${size}:`, error);
        chrome.browserAction.setIcon({
          path: {
            16: getIconPath(16),
            32: getIconPath(32),
            48: getIconPath(48),
            128: getIconPath(128),
          },
        });
        return;
      }
    }
    
    chrome.browserAction.setIcon({ imageData: iconData });
  }
};

const toggleExtension = async () => {
  const newState = !isEnabled;
  await saveEnabledState(newState);
  await setIconState(newState);
  
  if (newState) {
    console.log("VoxAura: Extension enabled");
    broadcastProgress("VoxAura Enabled");
    if (!isInitialized && !isInitializing) {
      init().catch((err) => console.error("VoxAura: Init error:", err));
    } else if (
      isInitialized &&
      commandListener &&
      !commandListener.isListening
    ) {
      commandListener
        .start()
        .catch((err) =>
          console.error("VoxAura: Error starting command listener:", err)
        );
    }
    setTimeout(() => {
      broadcastProgress("");
    }, 2000);
  } else {
    console.log("VoxAura: Extension disabled");
    broadcastProgress("VoxAura Disabled");
    if (commandListener && commandListener.isListening) {
      commandListener.stop();
    }
    setTimeout(() => {
      broadcastProgress("");
    }, 2000);
  }
};
chrome.browserAction.onClicked.addListener(() => {
  toggleExtension();
});

chrome.runtime.onInstalled.addListener(async () => {
  console.log("VoxAura: Extension installed");
  await loadEnabledState();
  await setIconState(isEnabled);
  
  if (isEnabled) {
    try {
      await navigator.permissions
        .query({ name: "microphone" })
        .then((result) => {
          console.log("VoxAura: Microphone permission state:", result.state);
          if (result.state === "prompt") {
          MicrophonePermissions.request();
          } else if (result.state === "granted") {
            init().catch((err) => console.error("VoxAura: Init error:", err));
        } else {
            console.log("VoxAura: Microphone permission denied, requesting...");
          MicrophonePermissions.request();
        }
      });
    } catch (error) {
      console.error("VoxAura: Error in onInstalled:", error);
    }
  }
});

chrome.runtime.onStartup.addListener(async () => {
  console.log("VoxAura: Browser startup");
  await loadEnabledState();
  await setIconState(isEnabled);
  
  if (isEnabled) {
    try {
      await navigator.permissions
        .query({ name: "microphone" })
        .then((result) => {
          console.log("VoxAura: Microphone permission state:", result.state);
          if (result.state === "prompt") {
          MicrophonePermissions.request();
          } else if (result.state === "granted") {
            init().catch((err) => console.error("VoxAura: Init error:", err));
        } else {
            console.log("VoxAura: Microphone permission denied, requesting...");
          MicrophonePermissions.request();
        }
      });
    } catch (error) {
      console.error("VoxAura: Error in onStartup:", error);
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { type, data } = message;
  console.log("VoxAura: Message received:", type, data);
  if (type === "permission" && data === "microphone-access-granted") {
    console.log("VoxAura: Microphone permission granted, initializing...");
    if (isEnabled) {
      init().catch((err) => console.error("VoxAura: Init error:", err));
    }
  } else if (type === "utterance") {
    if (isEnabled) {
      runner.run(data);
    }
  } else if (type === "createTab") {
    if (!message.url) {
      console.error("VoxAura: No URL provided for tab creation");
      if (sendResponse) {
        sendResponse({ success: false, error: "No URL provided" });
      }
      return true;
    }
    console.log(
      "VoxAura: Creating new tab with URL:",
      message.url,
      "active:",
      message.active
    );
    chrome.tabs.create(
      {
      url: message.url,
      active: message.active === false ? false : true,
      },
      (tab) => {
        console.log("VoxAura: Tab created:", tab.id);
      if (sendResponse) {
        sendResponse({ success: true, tabId: tab.id });
      }
      }
    );
    return true;
  }
});

const broadcastProgress = (message) => {
  if (message) {
    console.log("VoxAura: Progress:", message);
  }

  if (typeof chrome !== "undefined" && chrome.tabs) {
    chrome.tabs.query({}, (tabs) => {
      if (tabs && tabs.length > 0) {
        tabs.forEach((tab) => {
          try {
            if (
              tab.url &&
              (tab.url.startsWith("http://") || tab.url.startsWith("https://"))
            ) {
              chrome.tabs
                .sendMessage(tab.id, {
                  type: "transcription",
                  text: message,
                })
                .then(() => {
                  if (message) {
                    console.log(
                      `VoxAura: Message sent to tab ${tab.id}:`,
                      message
                    );
                  }
                })
                .catch((err) => {
                  if (message) {
                    console.log(
                      `VoxAura: Could not send to tab ${tab.id} (content script may not be ready):`,
                      err.message
                    );
  }
});
            }
          } catch (e) {
          }
        });
      }
    });
  }
};

const initVosk = async () => {
  if (voskModel) {
    console.log("VoxAura: Vosk model already loaded");
    return;
  }

  try {
    console.log(
      "VoxAura: Loading Vosk model (this may take a moment, ~40MB - fast small model)..."
    );
    broadcastProgress("Loading speech model... (this may take 5-10 seconds)");

    if (!window.Vosk || !window.Vosk.createModel) {
      throw new Error("Vosk library not loaded");
    }

    broadcastProgress("Initializing model loader...");
    const { createModel } = window.Vosk;

    broadcastProgress("Loading model files... (40MB)");
    
    const modelUrl = MODEL_PATH;
    console.log("VoxAura: Model URL:", modelUrl);
    
    try {
      console.log("VoxAura: Testing access to model archive:", modelUrl);
      const testResponse = await fetch(modelUrl, { method: 'HEAD' });
      if (testResponse.ok) {
        const size = testResponse.headers.get('content-length');
        console.log("VoxAura: ✓ Model archive is accessible", size ? `(${(parseInt(size) / 1024 / 1024 / 1024).toFixed(2)} GB)` : '');
      } else {
        console.warn("VoxAura: ✗ Model archive failed with status:", testResponse.status);
        throw new Error(`Model archive not accessible: HTTP ${testResponse.status}`);
      }
    } catch (testError) {
      console.error("VoxAura: ✗ Cannot access model archive:", testError.message);
      broadcastProgress("Error: Cannot access model archive file. Ensure vosk-model-small-en-us-0.15.zip exists in public/models/");
      throw new Error("Model archive not accessible: " + testError.message);
    }
    
    try {
      console.log("VoxAura: Calling createModel with:", modelUrl);
      
      const modelPromise = createModel(modelUrl);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Model loading timeout after 60 seconds")), 60000)
      );
      
      voskModel = await Promise.race([modelPromise, timeoutPromise]);
      console.log("VoxAura: Vosk model loaded successfully");
      broadcastProgress("Model loaded! Creating recognizer...");
    } catch (modelError) {
      console.error("VoxAura: Model loading error:", modelError);
      console.error("VoxAura: Error details:", {
        message: modelError.message,
        stack: modelError.stack,
        name: modelError.name
      });
      
      if (modelError.message && modelError.message.includes("fetch")) {
        console.error("VoxAura: This appears to be a file access issue.");
        broadcastProgress(
          `Error: Model file access failed. Check that vosk-model-small-en-us-0.15.zip exists in public/models/`
        );
      } else {
        broadcastProgress(
          `Error: Failed to load model. Check console for details.`
        );
      }
      throw modelError;
    }
    
    voskRecognizer = new voskModel.KaldiRecognizer(OFFLINE_SAMPLE_RATE);
    if (voskRecognizer.setWords) {
      voskRecognizer.setWords(true);
    }
    if (voskRecognizer.setPartialWords) {
      voskRecognizer.setPartialWords(true);
    }
    console.log("VoxAura: Command recognizer created");
    broadcastProgress("Ready! Say commands to control the browser.");

    setTimeout(() => {
      broadcastProgress("");
    }, 3000);
  } catch (error) {
    console.error("VoxAura: Error loading Vosk:", error);
    broadcastProgress(`Error loading model: ${error.message}`);
    setTimeout(() => {
      broadcastProgress("");
    }, 5000);
    throw error;
  }
};

const handleCommand = async (commandText) => {
  if (!isEnabled) {
    console.log("VoxAura: Extension is disabled, ignoring command");
    return;
  }
  
  chrome.windows.getAll({ populate: true }, (windows) => {
    if (!windows || windows.length === 0) {
      console.log("VoxAura: No windows found");
      return;
    }
    
    windows.sort((a, b) => (b.lastFocused || 0) - (a.lastFocused || 0));
    
    let activeTab = null;
    for (const win of windows) {
      if (win.tabs) {
        activeTab = win.tabs.find((tab) => tab.active);
        if (!activeTab && win.tabs.length > 0) {
          activeTab = win.tabs[0];
        }
        if (activeTab) {
          console.log("VoxAura: Found active tab in last focused window");
          processCommand(activeTab.id, commandText);
          return;
        }
      }
    }
    
    chrome.tabs.query({ active: true }, (tabs) => {
      if (!tabs || tabs.length === 0) {
        console.log("VoxAura: No active tabs found, ignoring command");
        return;
      }
      console.log("VoxAura: Found active tab in fallback search");
      processCommand(tabs[0].id, commandText);
    });
  });
};

const processCommand = (tabId, commandText) => {
  console.log("VoxAura: Processing command:", commandText);
  
  const utterance = parser.pickBestUtteranceDetected([commandText]);
  if (utterance) {
    console.log("VoxAura: Executing command:", utterance);
    chrome.tabs.get(tabId, (tab) => {
      if (chrome.runtime.lastError) {
        console.error("VoxAura: Error getting tab:", chrome.runtime.lastError);
        return;
      }
      if (!tab.active) {
    chrome.tabs.update(tabId, { active: true }, () => {
          if (chrome.runtime.lastError) {
            console.error("VoxAura: Error activating tab:", chrome.runtime.lastError);
            return;
          }
          chrome.tabs.get(tabId, (updatedTab) => {
            if (updatedTab && updatedTab.active) {
              runner.run(utterance);
            } else {
              setTimeout(() => {
                runner.run(utterance);
              }, 100);
            }
          });
        });
      } else {
        runner.run(utterance);
      }
    });
  } else {
    console.log("VoxAura: No valid command detected in:", commandText);
  }
};

const init = async () => {
  if (!isEnabled) {
    console.log("VoxAura: Extension is disabled, skipping initialization");
    return;
  }
  
  if (isInitializing || isInitialized) {
    console.log("VoxAura: Already initializing or initialized, skipping...");
    return;
  }
  
  isInitializing = true;
  console.log("VoxAura: Initializing...");
  
  try {
    await initVosk();
    console.log("VoxAura: Vosk initialized successfully");
    
    await MicrophonePermissions.request();
    commandListener = new CommandListener(voskModel, voskRecognizer);
    commandListener.onCommandDetected = async (type, text) => {
      if (type === "toggle") {
        await toggleExtension();
      } else if (type === "command") {
        await handleCommand(text);
      }
    };
    await commandListener.start();
    console.log(
      'VoxAura: Command listener started. Say commands directly (e.g., "click button", "play", "scroll down"). Say "shh" to toggle on/off.'
    );
    
    isInitialized = true;
    isInitializing = false;
  } catch (error) {
    console.error("VoxAura: Failed to initialize:", error);
    console.error("VoxAura: Error details:", error.message, error.stack);
    isInitializing = false;
    isInitialized = false;
  }
};

(async () => {
  await loadEnabledState();
  await setIconState(isEnabled);
  if (isEnabled) {
    try {
      const result = await navigator.permissions.query({ name: "microphone" });
      if (result.state === "granted") {
        init().catch((err) => console.error("VoxAura: Init error:", err));
      }
    } catch (error) {
      console.log(
        "VoxAura: Could not check microphone permission on load:",
        error
      );
    }
  }
})();
