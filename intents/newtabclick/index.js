/* globals chrome */

import helpers from "../../helpers.js";

/**
 * Click a link/button and open it in a new tab (without focusing the new tab)
 * @param {string[]} detectedKeywords
 */
const newTabClick = async (detectedKeywords) => {
  console.log(
    "VoxAura: New tab click command received with keywords:",
    detectedKeywords
  );
  const query = buildFuseSearchQuery(detectedKeywords);
  console.log("VoxAura: Search query:", query);
  const tab = await helpers.getActiveTab();
  await helpers.lazyInject(tab.id, [
    "vendor/fuse.js",
    "intents/newtabclick/fuseNewTabClick.js",
  ]);
  console.log("VoxAura: Sending newTabClick execute message");
    chrome.tabs.sendMessage(tab.id, {
    type: "executeIntent",
      data: {
      name: "newTabClick",
        param: query,
      },
    });
};

/**
 * Builds a fuzzy search query from detected keywords
 * Joins all keywords with spaces for Fuse.js fuzzy matching
 * @param {string[]} keywords - Array of detected keywords from speech recognition
 * @returns {string} - Query string for fuzzy matching
 */
const buildFuseSearchQuery = (keywords) => {
  if (!keywords || keywords.length === 0) {
    return "";
  }
  return keywords.join(" ").trim();
};

export default newTabClick;
