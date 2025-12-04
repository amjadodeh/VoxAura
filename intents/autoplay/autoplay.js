/* globals communicate */

this.autoplay = (function () {
  communicate.register('autoplay', toggleAutoplay);

  function toggleAutoplay(state) {
    console.log('VoxAura: Attempting to set autoplay to:', state);
    
    const selectors = [
      'button[aria-label*="Autoplay"]',
      'button[aria-label*="autoplay"]',
      'button[title*="Autoplay"]',
      'button[title*="autoplay"]',
      'tp-yt-paper-toggle-button[aria-label*="Autoplay"]',
      'tp-yt-paper-toggle-button[aria-label*="autoplay"]',
      'ytd-toggle-button-renderer[aria-label*="Autoplay"]',
      'ytd-toggle-button-renderer[aria-label*="autoplay"]',
      'button[class*="autoplay"]',
      'tp-yt-paper-toggle-button',
    ];
    
    let autoplayToggle = null;
    
    const player = document.querySelector('#movie_player, .html5-video-player');
    if (player) {
      console.log('VoxAura: Found YouTube player');
      for (const selector of selectors) {
        autoplayToggle = player.querySelector(selector) || document.querySelector(selector);
        if (autoplayToggle) {
          console.log('VoxAura: Found autoplay toggle with selector:', selector);
          break;
        }
      }
    }
    
    if (!autoplayToggle) {
      console.log('VoxAura: Searching document-wide for autoplay toggle');
      for (const selector of selectors) {
        autoplayToggle = document.querySelector(selector);
        if (autoplayToggle) {
          console.log('VoxAura: Found autoplay toggle with selector:', selector);
          break;
        }
      }
    }
    
    if (!autoplayToggle) {
      const allToggles = document.querySelectorAll('tp-yt-paper-toggle-button, ytd-toggle-button-renderer, button[role="switch"]');
      for (let i = 0; i < allToggles.length; i++) {
        const toggle = allToggles[i];
        const ariaLabel = toggle.getAttribute('aria-label') || '';
        const text = toggle.textContent || '';
        if (ariaLabel.toLowerCase().includes('autoplay') || text.toLowerCase().includes('autoplay')) {
          autoplayToggle = toggle;
          console.log('VoxAura: Found autoplay toggle by text/aria-label');
          break;
        }
      }
    }
    
    if (autoplayToggle) {
      const isChecked = autoplayToggle.getAttribute('aria-checked') === 'true' || 
                       autoplayToggle.hasAttribute('checked') ||
                       autoplayToggle.classList.contains('checked');
      
      console.log('VoxAura: Current autoplay state:', isChecked);
      
      let shouldEnable = false;
      if (state === 'on') {
        shouldEnable = true;
      } else if (state === 'off') {
        shouldEnable = false;
      } else {
        shouldEnable = !isChecked;
      }
      
      if (shouldEnable !== isChecked) {
        console.log('VoxAura: Clicking autoplay toggle to set to:', shouldEnable);
        autoplayToggle.click();
        console.log('VoxAura: Autoplay toggled successfully');
      } else {
        console.log('VoxAura: Autoplay already in desired state');
      }
    } else {
      console.log('VoxAura: Autoplay toggle not found');
      console.log('VoxAura: Available toggle buttons:', 
        Array.from(document.querySelectorAll('tp-yt-paper-toggle-button, ytd-toggle-button-renderer')).map(b => ({
          ariaLabel: b.getAttribute('aria-label'),
          text: b.textContent,
          classes: Array.from(b.classList),
        })));
    }
  }
}());

