/* globals communicate */

this.search = (function () {
  communicate.register('search', performSearch);

  function performSearch(query) {
    const voiceSearchSelectors = [
      'button[aria-label*="Search with your voice"]',
      'button[aria-label*="Voice search"]',
      'button[aria-label*="voice search"]',
      'button[title*="Search with your voice"]',
      'button[title*="Voice search"]',
      'ytd-searchbox button[aria-label*="voice"]',
      'ytd-searchbox button[aria-label*="Voice"]',
      'button#voice-search-button',
      'button.voice-search-button',
      'ytd-searchbox button yt-icon[class*="microphone"]',
      'ytd-searchbox button[aria-label*="microphone"]',
      'button[aria-label*="microphone"]',
    ];
    
    let voiceButton = null;
    for (const selector of voiceSearchSelectors) {
      voiceButton = document.querySelector(selector);
      if (voiceButton) {
        if (voiceButton.tagName === 'YT-ICON') {
          voiceButton = voiceButton.closest('button');
        }
        if (voiceButton) {
          break;
        }
      }
    }
    
    if (!voiceButton) {
      const allButtons = document.querySelectorAll('ytd-searchbox button, button[aria-label*="Search"]');
      for (let i = 0; i < allButtons.length; i++) {
        const btn = allButtons[i];
        const hasMicrophone = btn.querySelector('yt-icon[class*="microphone"], svg[class*="microphone"], path[d*="M12"]');
        if (hasMicrophone || btn.getAttribute('aria-label')?.toLowerCase().includes('voice')) {
          voiceButton = btn;
          break;
        }
      }
    }
    
    if (voiceButton) {
      voiceButton.click();
      console.log('VoxAura: Clicked YouTube voice search button');
    } else {
      console.log('VoxAura: YouTube voice search button not found');
      const searchBox = document.querySelector('input[name="search_query"], input#search, ytd-searchbox input');
      if (searchBox) {
        searchBox.focus();
        console.log('VoxAura: Focused search box as fallback');
      }
    }
  }
}());

