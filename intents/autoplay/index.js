/* globals chrome */

import helpers from '../../helpers.js';

/**
 * Toggle autoplay on/off (primarily for YouTube)
 * @param {string} state - 'on', 'off', or 'toggle'
 */
const autoplay = async (state) => {
  console.log('VoxAura: Autoplay command received, state:', state);
  const tab = await helpers.getActiveTab();
  console.log('VoxAura: Current tab URL:', tab.url);
  if (!tab.url || !tab.url.includes('youtube.com')) {
    console.log('VoxAura: Autoplay command only works on YouTube');
    return;
  }
  
  console.log('VoxAura: Injecting autoplay script');
  await helpers.lazyInject(tab.id, [
    'intents/autoplay/autoplay.js',
  ]);
    console.log('VoxAura: Sending autoplay execute message');
    chrome.tabs.sendMessage(tab.id, {
      type: 'executeIntent',
      data: {
        name: 'autoplay',
        param: state,
      },
    });
};

export default autoplay;

