/* globals chrome */

const getActiveTab = async () => new Promise((resolve) => chrome.tabs.query({
  active: true,
  currentWindow: true,
}, (tabs) => {
  resolve(tabs[0]);
}));

const lazyInject = async (tabId, scripts) => {
  if (!tabId) {
    throw new Error(`Invalid tabId: ${tabId}`);
  }
  
  let loadedScripts = await getLoadedScripts(tabId);
  if (!loadedScripts) {
    loadedScripts = {};
  }
  
  const scriptsToInject = [];
  for (let i = 0; i < scripts.length; i++) {
    if (!loadedScripts[scripts[i]]) {
      scriptsToInject.push(scripts[i]);
    }
  }
  
  if (scriptsToInject.length === 0) {
    return;
  }
  
  for (let i = 0; i < scriptsToInject.length; i++) {
    try {
      // eslint-disable-next-line no-await-in-loop
      await chrome.tabs.executeScript(tabId, { file: scriptsToInject[i] });
      chrome.tabs.sendMessage(tabId, {
        type: 'scriptsLoaded',
        scriptKey: scriptsToInject[i],
      }, () => {
        if (chrome.runtime.lastError) {
          console.log('VoxAura: Could not mark script as loaded:', scriptsToInject[i], chrome.runtime.lastError.message);
        }
      });
    } catch (error) {
      console.error('VoxAura: Error injecting script:', scriptsToInject[i], error);
    }
  }
  
  let retries = 0;
  while (retries < 3) {
    loadedScripts = await getLoadedScripts(tabId);
    if (loadedScripts) {
      let allLoaded = true;
      for (let i = 0; i < scriptsToInject.length; i++) {
        if (!loadedScripts[scriptsToInject[i]]) {
          allLoaded = false;
          break;
        }
      }
      if (allLoaded) {
        return;
      }
    }
    retries++;
    if (retries < 3) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }
};

const getLoadedScripts = async (tabId) => {
  try {
    return new Promise((resolve) => chrome.tabs.sendMessage(tabId, {
      type: 'getLoadedScripts',
    }, (response) => {
      if (response && response.loadedScripts) {
        resolve(response.loadedScripts);
      } else if (chrome.runtime.lastError) {
        // we must check chrome.runtime.lastError, otherwise an error will appear in the console.
        resolve(null);
      } else {
        resolve(null);
      }
    }));
  } catch (e) {
    return null;
  }
};

const getTabCount = async () => new Promise((resolve) => chrome.tabs.query(
  { currentWindow: true },
  (tabs) => {
    resolve(tabs.length);
  },
));

export default {
  lazyInject,
  getActiveTab,
  getTabCount,
};
