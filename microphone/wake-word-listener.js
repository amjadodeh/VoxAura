/**
 * Vosk-based wake word listener
 * Continuously listens for a wake phrase, then triggers command recording
 */

const WAKE_PHRASES = [
  // Standard variations
  "vox",
  "fox",
  "box",

  // Phonetic variations
  "vax",
  "vocks",
  "voks",
  "vawks",
  "vahx",
  "vahks",
  "vaux",
  "focks",
  "foks",
  "fawks",
  "fahx",
  "fahks",
  "bocks",
  "boks",
  "bawks",
  "bahx",
  "bahks",

  // Common mispronunciations
  "vawx",
  "vawcks",
  "fawx",
  "fawcks",
  "bawx",
  "bawcks",

  // With articles
  "a vox",
  "the vox",
  "a fox",
  "the fox",
  "a box",
  "the box",
  "a vax",
  "the vax",
  "a vocks",
  "the vocks",

  // Plural forms
  "voxes",
  "foxes",
  "boxes",

  // Possessive
  "vox's",
  "fox's",
  "box's",

  // Common speech recognition errors (consonant substitutions)
  "woks",
  "wocks",
  "wox",
  "pocks",
  "pox",
  "docks",
  "dox",
  "locks",
  "lox",
  "socks",
  "sox",
  "rocks",
  "rox",
  "mocks",
  "mox",
  "knocks",
  "knox",
  "tocks",
  "tox",
  "cocks",
  "cox",
  "hocks",
  "hox",
  "jocks",
  "jox",
  "yocks",
  "yox",
  "zocks",
  "zox",

  // Common speech recognition errors (vowel substitutions)
  "vix",
  "fix",
  "bix",
  "vex",
  "fex",
  "bex",
  "vux",
  "fux",
  "bux",

  // Common word substitutions
  "wake",
  "make",
  "take",
  "lake",
  "bake",
  "cake",

  // Common transcription typos
  "v o x",
  "f o x",
  "b o x",
  "vox.",
  "fox.",
  "box.",

  // Regional/dialect variations
  "vo'x",
  "fo'x",
  "bo'x",
  "voxx",
  "foxx",
  "boxx",

  // Common speech recognition number substitutions
  "6",
  "six",

  // Very common mishearings
  "walks",
  "talks",
  "stalks",
  "works",
  "forks",

  // Similar sounding words
  "vogue",
  "volks",
  "voice",
  "volts",
  "vaults",
  "votes",
  "vokes",
]; // Comprehensive variations of "Vox" for wake word detection
const OFFLINE_SAMPLE_RATE = 16000;

class WakeWordListener {
  constructor(model, recognizer) {
    this.model = model;
    this.recognizer = recognizer;
    this.audioContext = null;
    this.micStream = null;
    this.micWorkletNode = null;
    this.workletLoaded = false;
    this.isListening = false;
    this.onWakeWordDetected = null;
    this.lastWakeWordTime = 0;
    this.WAKE_WORD_COOLDOWN = 1000; // Reduced to 1000ms for maximum speed
  }

  async start() {
    if (this.isListening) {
      console.log("WakeWordListener: Already listening");
      return;
    }

    if (!this.recognizer) {
      console.error("WakeWordListener: Recognizer not set");
      throw new Error("Recognizer not initialized");
    }

    console.log("WakeWordListener: Starting continuous wake word detection...");
    this.isListening = true;

    try {
      // Create AudioContext
      if (!this.audioContext) {
        this.audioContext = new (window.AudioContext ||
          window.webkitAudioContext)({
          sampleRate: OFFLINE_SAMPLE_RATE,
        });
      }

      if (this.audioContext.state === "suspended") {
        await this.audioContext.resume();
      }

      // Load AudioWorklet processor
      if (!this.workletLoaded) {
        const workletUrl = chrome.runtime.getURL(
          "public/microphone-processor.js"
        );
        await this.audioContext.audioWorklet.addModule(workletUrl);
        this.workletLoaded = true;
        console.log("WakeWordListener: AudioWorklet loaded");
      }

      // Get microphone stream
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      console.log("WakeWordListener: Microphone access granted");

      // Create audio nodes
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

      // Set up recognizer event listeners (EventEmitter-style API)
      this.recognizer.on("result", (message) => {
        if (!this.isListening) return;
        const text = (message.text || message.result?.text || "")
          .toLowerCase()
          .trim();
        if (text) {
          this.checkForWakeWord(text);
        }
      });

      this.recognizer.on("partialresult", (message) => {
        if (!this.isListening) return;
        const text = (message.partial || "").toLowerCase().trim();
        if (text) {
          this.checkForWakeWord(text);
        }
      });

      // Handle audio data from worklet and process with Vosk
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

          // Process with Vosk recognizer - results will come through event listeners
          if (this.recognizer.acceptWaveform) {
            this.recognizer.acceptWaveform(buffer);
          }
        } catch (error) {
          console.error("WakeWordListener: Error processing audio:", error);
        }
      };

      // Connect audio nodes
      sourceNode.connect(this.micWorkletNode);
      this.micWorkletNode.connect(this.audioContext.destination);

      console.log(
        "WakeWordListener: Listening for wake words:",
        WAKE_PHRASES.join(", ")
      );
    } catch (error) {
      console.error("WakeWordListener: Error starting:", error);
      this.isListening = false;
      throw error;
    }
  }

  checkForWakeWord(text) {
    // Prevent rapid re-triggering with cooldown
    const now = Date.now();
    if (now - this.lastWakeWordTime < this.WAKE_WORD_COOLDOWN) {
      return; // Still in cooldown, ignore
    }

    // Check if any wake phrase is in the text
    for (const phrase of WAKE_PHRASES) {
      const phraseLower = phrase.toLowerCase();
      const textLower = text.toLowerCase();

      if (textLower.includes(phraseLower)) {
        console.log(`WakeWordListener: Wake word "${phrase}" detected!`);
        this.lastWakeWordTime = now; // Update cooldown timer

        // Extract command from the same utterance (everything after the wake word)
        const phraseIndex = textLower.indexOf(phraseLower);
        let extractedCommand = null;

        if (phraseIndex !== -1) {
          // Get text after the wake word phrase
          const afterPhrase = text
            .substring(phraseIndex + phrase.length)
            .trim();

          // Also check if there's a space-separated word right after
          // Handle cases like "vox click button" or "vox play"
          if (afterPhrase) {
            extractedCommand = afterPhrase;
            console.log(
              `WakeWordListener: Extracted command from utterance: "${extractedCommand}"`
            );
          }
        }

        if (this.onWakeWordDetected) {
          // Pass the extracted command if available
          this.onWakeWordDetected(extractedCommand);
        }
        return;
      }
    }
  }

  stop() {
    if (!this.isListening) return;

    this.isListening = false;
    console.log("WakeWordListener: Stopping...");

    try {
      // Remove event listeners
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

      // Don't close AudioContext - we'll reuse it
      // Just mark worklet as needing reload if context was closed
      if (this.audioContext && this.audioContext.state === "closed") {
        this.audioContext = null;
        this.workletLoaded = false;
      }

      console.log("WakeWordListener: Stopped");
    } catch (error) {
      console.error("WakeWordListener: Error stopping:", error);
    }
  }
}

export default WakeWordListener;
