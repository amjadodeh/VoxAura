/**
 * Vosk-based recorder for offline speech recognition
 */
import { TIMEOUTS } from '../constants.js';

const OFFLINE_SAMPLE_RATE = 16000;

class VoskRecorder {
  constructor(model, recognizer) {
    this.model = model;
    this.recognizer = recognizer;
    this.audioContext = null;
    this.micStream = null;
    this.micWorkletNode = null;
    this.workletLoaded = false;
    this.isRecording = false;
    this.lastResult = '';
    this.resultTimeout = null;
  }

  async startRecording() {
    if (this.isRecording) {
      console.log('VoskRecorder: Already recording');
      return;
    }

    console.log('VoskRecorder: Starting recording...');
    this.isRecording = true;
    this.lastResult = '';

    try {
      if (!this.audioContext) {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
          sampleRate: OFFLINE_SAMPLE_RATE,
        });
      }

      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      if (!this.workletLoaded) {
        const workletUrl = chrome.runtime.getURL('public/microphone-processor.js');
        await this.audioContext.audioWorklet.addModule(workletUrl);
        this.workletLoaded = true;
        console.log('VoskRecorder: AudioWorklet loaded');
      }

      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('VoskRecorder: Microphone access granted');

      const sourceNode = this.audioContext.createMediaStreamSource(this.micStream);
      this.micWorkletNode = new AudioWorkletNode(
        this.audioContext,
        'microphone-processor',
        {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          channelCount: 1,
        }
      );

      this.micWorkletNode.port.onmessage = (event) => {
        if (event.data.audioData && this.recognizer?.acceptWaveform) {
          const audioData = new Float32Array(event.data.audioData);
          const buffer = this.audioContext.createBuffer(
            1,
            audioData.length,
            OFFLINE_SAMPLE_RATE
          );
          buffer.getChannelData(0).set(audioData);
          this.recognizer.acceptWaveform(buffer);
        }
      };

      sourceNode.connect(this.micWorkletNode);
      this.micWorkletNode.connect(this.audioContext.destination);

      this.recognizer.on('result', (message) => {
        const text = message.text || message.result?.text || '';
        if (text && text.trim()) {
          console.log('VoskRecorder: Final result:', text);
          this.handleResult(text);
        }
      });

      this.recognizer.on('partialresult', (message) => {
        const text = message.partial || '';
        if (text.trim()) {
          console.log('VoskRecorder: Partial result:', text);
          this.lastResult = text;
          
          const firstWord = text.split(' ')[0].toLowerCase();
          const commandWords = ['click', 'open', 'close', 'back', 'forward', 'scroll', 'play', 'rewind', 'skip', 'pause', 'clicks', 'quick', 'focus', 'go'];
          const hasCommand = commandWords.includes(firstWord);
          
          if (this.resultTimeout) {
            clearTimeout(this.resultTimeout);
          }
          
          const delay = hasCommand ? 100 : 150;
          this.resultTimeout = setTimeout(() => {
            if (this.lastResult) {
              this.handleResult(this.lastResult);
            }
          }, delay);
        }
      });

      this.onStart();

      setTimeout(() => {
        if (this.isRecording) {
          console.log('VoskRecorder: Timeout reached');
          if (this.lastResult) {
            this.handleResult(this.lastResult);
          } else {
            this.stopRecording();
            this.onEndRecording([]);
          }
        }
      }, TIMEOUTS.WAIT_FOR_COMMAND);

    } catch (error) {
      console.error('VoskRecorder: Error starting recording:', error);
      this.isRecording = false;
      this.onEndRecording([]);
    }
  }

  handleResult(text) {
    if (!this.isRecording) return;
    
    this.stopRecording();
    const phrases = [text];
    this.onEndRecording(phrases);
  }

  stopRecording() {
    if (!this.isRecording) return;
    
    this.isRecording = false;
    
    if (this.resultTimeout) {
      clearTimeout(this.resultTimeout);
      this.resultTimeout = null;
    }

    if (this.micWorkletNode) {
      this.micWorkletNode.port.onmessage = null;
      this.micWorkletNode.disconnect();
      this.micWorkletNode = null;
    }

    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
      this.audioContext = null;
      this.workletLoaded = false;
    }

    if (this.micStream) {
      this.micStream.getTracks().forEach(track => track.stop());
      this.micStream = null;
    }

    console.log('VoskRecorder: Stopped recording');
  }

  onStart() {
  }

  onEndRecording() {
  }
}

export default VoskRecorder;

