/* globals Fuse, communicate, chrome */

this.newTabClick = (function () {
  let isProcessing = false; // Guard to prevent duplicate tab creation
  
  communicate.register('newTabClick', (query) => {
    if (isProcessing) {
      console.log('VoxAura: New tab click already processing, ignoring duplicate');
      return;
    }
    isProcessing = true;
    newTabClickIfFound(query.trim());
    setTimeout(() => {
      isProcessing = false;
    }, 1000);
  });

  /**
   * @param {string} query
   */
  function newTabClickIfFound(query) {
    if (!query || !query.trim()) {
      console.log('VoxAura: Empty query, nothing to click');
      return;
    }
    
    console.log('VoxAura: Searching for:', query);
    const options = getFuseOptions();
    const searchContent = getStructuredSearchContent();
    const fuse = new Fuse(searchContent, options);
    const matches = fuse.search(query.trim());
    
    console.log('VoxAura: Found', matches.length, 'matches');
    if (!matches.length) {
      console.log('VoxAura: No matches found for query:', query);
      return;
    }
    
    if (matches.length > 0) {
      console.log('VoxAura: Top match:', matches[0].item.text || matches[0].item.title || matches[0].item.label, 'score:', matches[0].score);
    }
    
    let found;
    for (let i = 0; i < matches.length; i++) {
      const el = matches[i].item.element;
      if (isInViewport(el)) {
        found = el;
        console.log('VoxAura: Found visible element:', el.textContent || el.innerText);
        break;
      }
    }
    if (!found) {
      found = matches[0].item.element;
      console.log('VoxAura: Using first match (not in viewport):', found.textContent || found.innerText);
    }
    
    let url = null;
    if (found.tagName === 'A' && found.href) {
      url = found.href;
    } else if (found.closest('a') && found.closest('a').href) {
      url = found.closest('a').href;
    } else if (found.onclick || found.getAttribute('onclick')) {
      return;
    }
    
    if (url) {
      highlightElement(found);
      console.log('VoxAura: Found URL for new tab click:', url);
      setTimeout(() => {
        if (typeof chrome !== 'undefined' && chrome.runtime) {
          chrome.runtime.sendMessage({
            type: 'createTab',
            url: url,
            active: false,
          }, (response) => {
            if (chrome.runtime.lastError) {
              console.error('VoxAura: Error creating tab:', chrome.runtime.lastError);
            } else {
              console.log('VoxAura: Tab creation response:', response);
            }
          });
        } else {
          console.error('VoxAura: chrome.runtime not available');
        }
      }, 100);
    } else {
      console.log('VoxAura: No URL found for element:', found);
    }
  }

  function getStructuredSearchContent() {
    const content = [];
    const links = findLinks();
    for (let i = 0; i < links.length; i++) {
      content.push({
        element: links[i],
        text: links[i].innerText,
        label: links[i].getAttribute('aria-label'),
        title: links[i].getAttribute('title'),
        url: links[i].url || links[i].href,
      });
    }
    return content;
  }

  function getFuseOptions() {
    return {
      caseSensitive: false,
      shouldSort: true,
      tokenize: true,
      matchAllTokens: false,
      findAllMatches: true,
      includeScore: true,
      threshold: 0.5,
      location: 0,
      distance: 200,
      maxPatternLength: 100,
      minMatchCharLength: 2,
      keys: [
        {
          name: 'title',
          weight: 0.7,
        },
        {
          name: 'text',
          weight: 0.7,
        },
        {
          name: 'label',
          weight: 0.7,
        },
        {
          name: 'url',
          weight: 0.3,
        },
      ],
    };
  }

  function isInViewport(el) {
    const width = window.innerWidth || document.documentElement.clientWidth;
    const height = window.innerHeight || document.documentElement.clientHeight;
    const bounding = el.getBoundingClientRect();
    return (
      bounding.top + bounding.height >= 0
        && bounding.left + bounding.width >= 0
        && bounding.right - bounding.width <= width
        && bounding.bottom - bounding.height <= height
    );
  }

  function highlightElement(el) {
    el.style.backgroundColor = 'rgba(255, 0, 0, 0.3)'; // eslint-disable-line no-param-reassign
  }

  function findLinks() {
    const url = window.location.href;

    if (url.includes('mail.google.com')) {
      return document.body.querySelectorAll('a,button,span');
    }

    return document.body.querySelectorAll('a,button');
  }
}());

