class MicrophoneProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.bufferSize = 256;
    this.buffer = new Float32Array(this.bufferSize);
    this.bufferIndex = 0;
  }

  process(inputs, outputs) {
    const input = inputs[0];
    
    if (input && input.length > 0 && input[0]) {
      const inputChannel = input[0];
      
      for (let i = 0; i < inputChannel.length; i++) {
        this.buffer[this.bufferIndex++] = inputChannel[i];
        
        if (this.bufferIndex >= this.bufferSize) {
          const audioData = Array.from(this.buffer);
          this.port.postMessage({ audioData });
          this.bufferIndex = 0;
        }
      }
    }
    
    return true;
  }
}

registerProcessor('microphone-processor', MicrophoneProcessor);

