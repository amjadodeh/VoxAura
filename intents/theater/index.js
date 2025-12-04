/* globals chrome */

import helpers from '../../helpers.js';

/**
 * Toggle theater mode on YouTube
 */
const theater = async () => {
  console.log('VoxAura: Theater command received');
  const tab = await helpers.getActiveTab();
  console.log('VoxAura: Current tab URL:', tab.url);
  if (!tab.url || !tab.url.includes('youtube.com')) {
    console.log('VoxAura: Theater mode only works on YouTube');
    return;
  }
  
  console.log('VoxAura: Injecting theater mode script');
  await helpers.lazyInject(tab.id, [
    'intents/theater/theater.js',
  ]);
    console.log('VoxAura: Sending theater mode execute message');
    chrome.tabs.sendMessage(tab.id, {
      type: 'executeIntent',
      data: {
        name: 'theater',
      },
    });
};

export default theater;

