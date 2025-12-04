/* globals chrome */

import helpers from '../../helpers.js';

/**
 * Search on YouTube - clicks the voice search button
 * @param {string[]} detectedKeywords - Not used, but kept for compatibility
 */
const search = async (detectedKeywords) => {
  console.log('VoxAura: Search command received');
  const tab = await helpers.getActiveTab();
  console.log('VoxAura: Current tab URL:', tab.url);
  if (!tab.url || !tab.url.includes('youtube.com')) {
    console.log('VoxAura: Search command only works on YouTube');
    return;
  }
  
  console.log('VoxAura: Injecting search script');
  await helpers.lazyInject(tab.id, [
    'intents/search/search.js',
  ]);
    console.log('VoxAura: Sending search execute message');
    chrome.tabs.sendMessage(tab.id, {
      type: 'executeIntent',
      data: {
        name: 'search',
        param: '', // No query needed - we're clicking the voice button
      },
    });
};

export default search;

