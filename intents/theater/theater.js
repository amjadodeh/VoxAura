/* globals communicate */

this.theater = (function () {
  communicate.register('theater', toggleTheaterMode);

  function toggleTheaterMode() {
    console.log('VoxAura: Attempting to toggle theater mode');
    
    const selectors = [
      'button.ytp-size-button',
      'button[aria-label*="Theater mode"]',
      'button[aria-label*="theater mode"]',
      'button[aria-label*="Theater"]',
      'button[aria-label*="theater"]',
      'button[title*="Theater mode"]',
      'button[title*="theater mode"]',
      'button[data-title-no-tooltip="Theater mode"]',
      'button[data-title-no-tooltip="theater mode"]',
    ];
    
    let theaterButton = null;
    
    const player = document.querySelector('#movie_player, .html5-video-player');
    if (player) {
      console.log('VoxAura: Found YouTube player');
      const sizeButton = player.querySelector('.ytp-size-button');
      if (sizeButton) {
        theaterButton = sizeButton;
        console.log('VoxAura: Found size button in player:', sizeButton);
      } else {
        const allButtons = player.querySelectorAll('button');
        for (let i = 0; i < allButtons.length; i++) {
          const btn = allButtons[i];
          const ariaLabel = btn.getAttribute('aria-label') || '';
          const title = btn.getAttribute('title') || '';
          if (ariaLabel.toLowerCase().includes('theater') || 
              ariaLabel.toLowerCase().includes('size') ||
              title.toLowerCase().includes('theater') ||
              btn.classList.contains('ytp-size-button')) {
            theaterButton = btn;
            console.log('VoxAura: Found theater button by aria-label/title:', btn);
            break;
          }
        }
      }
    }
    
    if (!theaterButton) {
      console.log('VoxAura: Searching document-wide for theater button');
      for (const selector of selectors) {
        theaterButton = document.querySelector(selector);
        if (theaterButton) {
          console.log('VoxAura: Found theater button with selector:', selector);
          break;
        }
      }
    }
    
    if (theaterButton) {
      console.log('VoxAura: Clicking theater button');
      theaterButton.click();
      console.log('VoxAura: Theater mode toggled successfully');
    } else {
      console.log('VoxAura: Theater mode button not found');
      console.log('VoxAura: Available buttons in player:', 
        player ? Array.from(player.querySelectorAll('button')).map(b => ({
          ariaLabel: b.getAttribute('aria-label'),
          title: b.getAttribute('title'),
          classes: Array.from(b.classList),
        })) : 'No player found');
    }
  }
}());

