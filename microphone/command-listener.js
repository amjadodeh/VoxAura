/**
 * Vosk-based continuous command listener
 * Continuously listens for commands without requiring a wake word
 */

import { COMMAND_VARIATIONS, findMatchingCommand } from '../intentEngine/command-variations.js';

const OFFLINE_SAMPLE_RATE = 16000;

class CommandListener {
  constructor(model, recognizer) {
    this.model = model;
    this.recognizer = recognizer;
    this.audioContext = null;
    this.micStream = null;
    this.micWorkletNode = null;
    this.workletLoaded = false;
    this.isListening = false;
    this.onCommandDetected = null;
    this.lastCommandTime = 0;
    this.COMMAND_COOLDOWN = 100;
    this.lastTranscriptionTime = 0;
    this.transcriptionTimeout = null;
  }

  broadcastTranscription(text) {
    if (!text || !text.trim()) {
      console.log('CommandListener: broadcastTranscription called with empty text');
      return;
    }
    
    console.log('CommandListener: Broadcasting transcription:', text.substring(0, 100));
    this.lastTranscriptionTime = Date.now();
    
    if (this.transcriptionTimeout) {
      clearTimeout(this.transcriptionTimeout);
    }
    
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (!tabs || tabs.length === 0) {
          console.log('CommandListener: No active tab found');
          return;
        }
        
        const activeTab = tabs[0];
        
        if (activeTab.url && (activeTab.url.startsWith('http://') || activeTab.url.startsWith('https://'))) {
          chrome.tabs.sendMessage(activeTab.id, {
                type: 'transcription',
                text: text,
          }, (response) => {
            if (chrome.runtime.lastError) {
              console.log(`CommandListener: ✗ Could not send transcription to active tab ${activeTab.id} (${activeTab.url?.substring(0, 50)}):`, chrome.runtime.lastError.message);
            } else {
              console.log(`CommandListener: ✓ Transcription sent to active tab ${activeTab.id} (${activeTab.url?.substring(0, 50)}):`, text.substring(0, 50));
        }
      });
        } else {
          console.log(`CommandListener: Active tab ${activeTab.id} is not http/https:`, activeTab.url?.substring(0, 50));
            }
          });
    } else {
      console.error('CommandListener: chrome.tabs is not available');
    }
    
    this.transcriptionTimeout = setTimeout(() => {
      if (typeof chrome !== 'undefined' && chrome.tabs) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (!tabs || tabs.length === 0) {
            return;
          }
          
          const activeTab = tabs[0];
          
          if (activeTab.url && (activeTab.url.startsWith('http://') || activeTab.url.startsWith('https://'))) {
            chrome.tabs.sendMessage(activeTab.id, {
                  type: 'transcription',
                  text: '',
            }, () => {
            });
          }
        });
      }
    }, 7000);
  }

  async start() {
    if (this.isListening) {
      console.log("CommandListener: Already listening");
      return;
    }

    if (!this.recognizer) {
      console.error("CommandListener: Recognizer not set");
      throw new Error("Recognizer not initialized");
    }

    console.log("CommandListener: Starting continuous command detection...");
    this.isListening = true;

    try {
      if (!this.audioContext) {
        this.audioContext = new (window.AudioContext ||
          window.webkitAudioContext)({
          sampleRate: OFFLINE_SAMPLE_RATE,
        });
      }

      if (this.audioContext.state === "suspended") {
        await this.audioContext.resume();
      }

      if (!this.workletLoaded) {
        const workletUrl = chrome.runtime.getURL(
          "public/microphone-processor.js"
        );
        await this.audioContext.audioWorklet.addModule(workletUrl);
        this.workletLoaded = true;
        console.log("CommandListener: AudioWorklet loaded");
      }

      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      console.log("CommandListener: Microphone access granted");

      const sourceNode = this.audioContext.createMediaStreamSource(
        this.micStream
      );
      this.micWorkletNode = new AudioWorkletNode(
        this.audioContext,
        "microphone-processor",
        {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          channelCount: 1,
        }
      );

      this.recognizer.on("result", (message) => {
        if (!this.isListening) return;
        const originalText = (message.text || message.result?.text || "").trim();
        const text = originalText.toLowerCase().trim();
        if (text) {
          this.broadcastTranscription(originalText);
          this.handleCommand(text);
        }
      });

      this.recognizer.on("partialresult", (message) => {
        if (!this.isListening) return;
        const originalText = (message.partial || "").trim();
        const text = originalText.toLowerCase().trim();
        if (text) {
          this.broadcastTranscription(originalText);
          this.handleCommand(text, true);
        }
      });

      this.micWorkletNode.port.onmessage = (event) => {
        if (!this.isListening || !event.data.audioData || !this.recognizer)
          return;

        try {
          const audioData = new Float32Array(event.data.audioData);
          const buffer = this.audioContext.createBuffer(
            1,
            audioData.length,
            OFFLINE_SAMPLE_RATE
          );
          buffer.getChannelData(0).set(audioData);
          
          if (this.recognizer.acceptWaveform) {
            this.recognizer.acceptWaveform(buffer);
          }
        } catch (error) {
          console.error("CommandListener: Error processing audio:", error);
        }
      };

      sourceNode.connect(this.micWorkletNode);
      this.micWorkletNode.connect(this.audioContext.destination);

      console.log("CommandListener: Listening for commands continuously...");
    } catch (error) {
      console.error("CommandListener: Error starting:", error);
      this.isListening = false;
      throw error;
    }
  }

  handleCommand(text, isPartial = false) {
    const now = Date.now();
    if (!isPartial && now - this.lastCommandTime < this.COMMAND_COOLDOWN) {
      return;
    }

    if (!isPartial) {
      const togglePhrases = ['shh', 'sh', 'shush', 'hush', 'quiet', 'silence'];
      const textLower = text.toLowerCase();
      for (const phrase of togglePhrases) {
        if (textLower === phrase || textLower.startsWith(phrase + ' ') || textLower.endsWith(' ' + phrase) || textLower.includes(' ' + phrase + ' ')) {
          console.log(`CommandListener: Toggle command "${phrase}" detected!`);
          this.lastCommandTime = now;
          if (this.onCommandDetected) {
            this.onCommandDetected('toggle', text);
          }
          return;
        }
      }
    }

    if (!isPartial) {
      const words = text.split(' ');
      const allCommandWords = Object.values(COMMAND_VARIATIONS).flat();
      const hasCommand = words.some(word => allCommandWords.includes(word.toLowerCase()));
      
      const firstWord = words[0]?.toLowerCase();
      const secondWord = words[1]?.toLowerCase();
      const thirdWord = words[2]?.toLowerCase();
      
      const firstCommand = firstWord ? findMatchingCommand(firstWord) : null;
      const secondCommand = secondWord ? findMatchingCommand(secondWord) : null;
      const thirdCommand = thirdWord ? findMatchingCommand(thirdWord) : null;
      
      const hasNewTabClick = words.length >= 3 && 
                             (firstCommand === 'new' || COMMAND_VARIATIONS.new?.includes(firstWord)) &&
                             (secondCommand === 'tab' || COMMAND_VARIATIONS.tab?.includes(secondWord)) &&
                             (thirdCommand === 'click' || COMMAND_VARIATIONS.click?.includes(thirdWord));
      
      const hasTheaterMode = words.length >= 2 && 
                             (firstCommand === 'theater' || COMMAND_VARIATIONS.theater?.includes(firstWord)) &&
                             (secondWord === 'mode' || secondWord === 'mod' || secondWord === 'mood');
      
      const hasAutoplay = words.length >= 2 && 
                          (firstCommand === 'autoplay' || COMMAND_VARIATIONS.autoplay?.includes(firstWord)) &&
                          (COMMAND_VARIATIONS.on?.includes(secondWord) || COMMAND_VARIATIONS.off?.includes(secondWord));
      
      if (hasCommand || hasNewTabClick || hasTheaterMode || hasAutoplay) {
        console.log(`CommandListener: Command detected: "${text}"`);
        this.lastCommandTime = now;
        if (this.onCommandDetected) {
          this.onCommandDetected('command', text);
        }
      }
    }
  }

  stop() {
    if (!this.isListening) return;

    this.isListening = false;
    console.log("CommandListener: Stopping...");

    try {
      if (this.recognizer && this.recognizer.removeAllListeners) {
        this.recognizer.removeAllListeners("result");
        this.recognizer.removeAllListeners("partialresult");
      }

      if (this.micWorkletNode) {
        this.micWorkletNode.port.onmessage = null;
        this.micWorkletNode.disconnect();
        this.micWorkletNode = null;
      }

      if (this.micStream) {
        this.micStream.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch (e) {
            console.log("Error stopping track:", e);
          }
        });
        this.micStream = null;
      }

      if (this.audioContext && this.audioContext.state === "closed") {
        this.audioContext = null;
        this.workletLoaded = false;
      }

      console.log("CommandListener: Stopped");
    } catch (error) {
      console.error("CommandListener: Error stopping:", error);
    }
  }
}

export default CommandListener;

