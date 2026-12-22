// Passes the microphone's samples from the audio thread to the page.

registerProcessor(
  'capture',
  class extends AudioWorkletProcessor {
    process([[channel]]) {
      if (channel) this.port.postMessage(channel.slice());
      return true;
    }
  },
);
