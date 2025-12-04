/* globals communicate */

this.media = (function () {
  communicate.register('play', play);
  communicate.register('pause', pause);
  communicate.register('rewind', rewind);
  communicate.register('skip', skip);

  function isPaused() {
    const video = document.querySelector('video');
    return video.paused;
  }

  function play() {
    if (isPaused()) {
      const video = document.querySelector('video');
      if (video) {
        video.play();
      }
    }
  }

  function pause() {
    const video = document.querySelector('video');
    if (video) {
      video.pause();
    }
  }

  function skip() {
    const video = document.querySelector('video');
    if (video) {
      video.currentTime = Math.min(video.currentTime + 10, video.duration);
      console.log('VoxAura: Skipped forward 10 seconds');
      return;
    }
    
    const fastForwardButton = document.querySelector("button[aria-label='Seek Forward'], button[aria-label*='Forward']");
    if (fastForwardButton) {
      fastForwardButton.click();
      console.log('VoxAura: Clicked skip button');
    } else {
      console.log('VoxAura: No video element or skip button found');
    }
  }

  function rewind() {
    const video = document.querySelector('video');
    if (video) {
      video.currentTime = Math.max(video.currentTime - 10, 0);
      console.log('VoxAura: Rewound 10 seconds');
      return;
    }
    
    const rewindButton = document.querySelector("button[aria-label='Seek Back'], button[aria-label*='Back']");
    if (rewindButton) {
      rewindButton.click();
      console.log('VoxAura: Clicked rewind button');
    } else {
      console.log('VoxAura: No video element or rewind button found');
    }
  }
}());
