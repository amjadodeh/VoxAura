/* globals communicate */

this.like = (function () {
  communicate.register('like', performLike);

  function performLike() {
    console.log('VoxAura: Attempting to toggle like');
    
    const selectors = [
      'button[aria-label*="like this video"]',
      'button[aria-label*="Like"]',
      'button[aria-label*="like"]',
      'button[title*="like this video"]',
      'button[title*="Like"]',
      'button[title*="like"]',
      'ytd-toggle-button-renderer[aria-label*="like"]',
      'ytd-toggle-button-renderer[aria-label*="Like"]',
      'like-button-view-model button',
      '#like-button button',
      'ytd-menu-renderer button[aria-label*="like"]',
      'ytd-reel-player-overlay-renderer button[aria-label*="like"]',
      'ytd-shorts #like-button button',
    ];
    
    let likeButton = null;
    
    for (const selector of selectors) {
      likeButton = document.querySelector(selector);
      if (likeButton) {
        const ariaLabel = likeButton.getAttribute('aria-label') || '';
        if (ariaLabel.toLowerCase().includes('like') && !ariaLabel.toLowerCase().includes('dislike')) {
          console.log('VoxAura: Found like button with selector:', selector);
          break;
        }
      }
    }
    
    if (!likeButton) {
      const allButtons = document.querySelectorAll('ytd-toggle-button-renderer button, #top-level-buttons button, ytd-menu-renderer button, ytd-reel-player-overlay-renderer button, ytd-shorts button');
      for (let i = 0; i < allButtons.length; i++) {
        const btn = allButtons[i];
        const ariaLabel = btn.getAttribute('aria-label') || '';
        if (ariaLabel.toLowerCase().includes('like') && !ariaLabel.toLowerCase().includes('dislike')) {
          likeButton = btn;
          console.log('VoxAura: Found like button by aria-label');
          break;
        }
      }
    }
    
    if (likeButton) {
      const isPressed = likeButton.getAttribute('aria-pressed') === 'true';
      console.log('VoxAura: Like button state - pressed:', isPressed);
      likeButton.click();
      console.log('VoxAura: Toggled like button');
    } else {
      console.log('VoxAura: Like button not found');
    }
  }
}());

