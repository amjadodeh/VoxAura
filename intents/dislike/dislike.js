/* globals communicate */

this.dislike = (function () {
  communicate.register('dislike', performDislike);

  function performDislike() {
    console.log('VoxAura: Attempting to toggle dislike');
    
    const selectors = [
      'button[aria-label*="dislike this video"]',
      'button[aria-label*="Dislike"]',
      'button[aria-label*="dislike"]',
      'button[title*="dislike this video"]',
      'button[title*="Dislike"]',
      'button[title*="dislike"]',
      'ytd-toggle-button-renderer[aria-label*="dislike"]',
      'ytd-toggle-button-renderer[aria-label*="Dislike"]',
      'dislike-button-view-model button',
      '#dislike-button button',
      'ytd-menu-renderer button[aria-label*="dislike"]',
      'ytd-reel-player-overlay-renderer button[aria-label*="dislike"]',
      'ytd-shorts #dislike-button button',
    ];
    
    let dislikeButton = null;
    
    for (const selector of selectors) {
      dislikeButton = document.querySelector(selector);
      if (dislikeButton) {
        const ariaLabel = dislikeButton.getAttribute('aria-label') || '';
        if (ariaLabel.toLowerCase().includes('dislike')) {
          console.log('VoxAura: Found dislike button with selector:', selector);
          break;
        }
      }
    }
    
    if (!dislikeButton) {
      const allButtons = document.querySelectorAll('ytd-toggle-button-renderer button, #top-level-buttons button, ytd-menu-renderer button, ytd-reel-player-overlay-renderer button, ytd-shorts button');
      for (let i = 0; i < allButtons.length; i++) {
        const btn = allButtons[i];
        const ariaLabel = btn.getAttribute('aria-label') || '';
        if (ariaLabel.toLowerCase().includes('dislike')) {
          dislikeButton = btn;
          console.log('VoxAura: Found dislike button by aria-label');
          break;
        }
      }
    }
    
    if (dislikeButton) {
      const isPressed = dislikeButton.getAttribute('aria-pressed') === 'true';
      console.log('VoxAura: Dislike button state - pressed:', isPressed);
      dislikeButton.click();
      console.log('VoxAura: Toggled dislike button');
    } else {
      console.log('VoxAura: Dislike button not found');
    }
  }
}());

