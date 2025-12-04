/* globals chrome */

import helpers from '../../helpers.js';

const dislike = async () => {
  console.log('VoxAura: Dislike command received');
  const tab = await helpers.getActiveTab();
  console.log('VoxAura: Current tab URL:', tab.url);
  if (!tab.url || !tab.url.includes('youtube.com')) {
    console.log('VoxAura: Dislike command only works on YouTube');
    return;
  }
  
  console.log('VoxAura: Injecting dislike script');
  await helpers.lazyInject(tab.id, [
    'intents/dislike/dislike.js',
  ]);
  console.log('VoxAura: Sending dislike execute message');
  chrome.tabs.sendMessage(tab.id, {
    type: 'executeIntent',
    data: {
      name: 'dislike',
    },
  });
};

export default dislike;

