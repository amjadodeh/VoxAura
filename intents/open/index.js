/* global chrome */

import helpers from '../../helpers.js';

/**
 * @param {string[]} detectedKeywords An array of keywords
 */
const open = async (detectedKeywords) => {
  const query = buildQuery(detectedKeywords);
  const tab = await createTab(`https://duckduckgo.com/?q=${query}`);
  
  chrome.tabs.onUpdated.addListener(function listener(tabId, changeInfo) {
    if (tabId === tab.id && changeInfo.status === 'complete') {
      chrome.tabs.onUpdated.removeListener(listener);
      extractFirstResult(tab.id);
    }
  });
};

const buildQuery = (keywords) => {
  const queryString = keywords.join(' ');
  return encodeURIComponent(queryString);
};

const createTab = async (url) => new Promise((resolve) => {
  chrome.tabs.create({ url }, (tab) => {
        resolve(tab);
  });
});

const extractFirstResult = async (tabId) => {
  chrome.tabs.executeScript(tabId, {
    code: `
      (function() {
        let firstResult = null;
        
        const resultLinks = document.querySelectorAll('a[data-testid="result-title-a"], a.result__a, a.result-link, .result a[href^="http"]');
        if (resultLinks.length > 0) {
          firstResult = resultLinks[0].href;
        }
        
        if (!firstResult) {
          const instantAnswer = document.querySelector('.zci-link, .instant-answer-link');
          if (instantAnswer && instantAnswer.href) {
            firstResult = instantAnswer.href;
          }
        }
        
        if (!firstResult) {
          const firstResultContainer = document.querySelector('.result, .web-result, [data-testid="result"]');
          if (firstResultContainer) {
            const link = firstResultContainer.querySelector('a[href^="http"]');
            if (link) {
              firstResult = link.href;
            }
          }
        }
        
        return firstResult;
      })();
    `
  }, (results) => {
    if (chrome.runtime.lastError) {
      console.error('VoxAura: Error extracting first result:', chrome.runtime.lastError);
      return;
    }
    
    const firstResultUrl = results && results[0];
    if (firstResultUrl) {
      console.log('VoxAura: Found first result:', firstResultUrl);
      chrome.tabs.update(tabId, { url: firstResultUrl });
    } else {
      console.log('VoxAura: No first result found, staying on search results page');
    }
  });
};

export default open;
