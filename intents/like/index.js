/* globals chrome */

import helpers from '../../helpers.js';

const like = async () => {
  console.log('VoxAura: Like command received');
  const tab = await helpers.getActiveTab();
  console.log('VoxAura: Current tab URL:', tab.url);
  if (!tab.url || !tab.url.includes('youtube.com')) {
    console.log('VoxAura: Like command only works on YouTube');
    return;
  }
  
  console.log('VoxAura: Injecting like script');
  await helpers.lazyInject(tab.id, [
    'intents/like/like.js',
  ]);
  console.log('VoxAura: Sending like execute message');
  chrome.tabs.sendMessage(tab.id, {
    type: 'executeIntent',
    data: {
      name: 'like',
    },
  });
};

export default like;

