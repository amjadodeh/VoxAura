/* globals chrome */

import helpers from '../../helpers.js';

/**
 *
 * @param {string[]} detectedKeywords
 */
const click = async (detectedKeywords) => {
  const query = buildFuseSearchQuery(detectedKeywords);
  const tab = await helpers.getActiveTab();
  await helpers.lazyInject(tab.id, [
    'vendor/fuse.js',
    'intents/click/fuseClick.js',
  ]);
    chrome.tabs.sendMessage(tab.id, {
      type: 'executeIntent',
      data: {
        name: 'click',
        param: query,
      },
    });
};

const buildFuseSearchQuery = (keywords) => {
  if (!keywords || keywords.length === 0) {
    return '';
  }
  return keywords.join(' ').trim();
};

export default click;
