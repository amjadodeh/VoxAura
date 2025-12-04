/* globals chrome */

import helpers from '../../helpers.js';

/**
 *
 * @param {string[]} detectedKeywords
 */
const handleMediaCommand = async (command) => {
  const tab = await helpers.getActiveTab();
  await helpers.lazyInject(tab.id, [
    'intents/media/media.js',
  ]);
    chrome.tabs.sendMessage(tab.id, {
      type: 'executeIntent',
      data: {
        name: `${command}`,
      },
    });
};

export default handleMediaCommand;
