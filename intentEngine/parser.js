import { findMatchingCommand, getCommandVariations } from './command-variations.js';

const commands = ['click', 'open', 'close', 'back', 'forward', 'scroll', 'play', 'rewind',
  'skip', 'pause', 'clicks', 'quick', 'focus', 'go', 'new', 'tab', 'theater', 'search', 'autoplay', 'reload', 'like', 'dislike'];

const parse = (utterance) => {
  const detectedKeywords = utterance.split(' ');
  const firstWord = detectedKeywords[0].toLowerCase();
  
  let command = findMatchingCommand(firstWord);
  
  if (!command) {
    command = firstWord;
  }
  
  detectedKeywords.shift();
  
  switch (command) {
    case 'click':
      return {
        command: 'click',
        detectedKeywords,
      };
    case 'new':
      if (detectedKeywords.length >= 2) {
        const tabWord = findMatchingCommand(detectedKeywords[0].toLowerCase()) || detectedKeywords[0].toLowerCase();
        const clickWord = findMatchingCommand(detectedKeywords[1].toLowerCase()) || detectedKeywords[1].toLowerCase();
        
        if ((tabWord === 'tab' || detectedKeywords[0].toLowerCase() === 'tab' || detectedKeywords[0].toLowerCase() === 'tap') &&
            (clickWord === 'click' || detectedKeywords[1].toLowerCase() === 'click' || detectedKeywords[1].toLowerCase() === 'clik' || detectedKeywords[1].toLowerCase() === 'klik')) {
          detectedKeywords.shift();
          detectedKeywords.shift();
          return {
            command: 'newTabClick',
            detectedKeywords,
          };
        }
      }
      break;
    case 'open':
    case 'go':
    case 'focus':
    case 'scroll':
    case 'search': {
      return {
        command,
        detectedKeywords,
      };
    }
    case 'close':
    case 'play':
    case 'pause':
    case 'rewind':
    case 'skip':
    case 'reload':
    case 'like':
    case 'dislike': {
      return {
        command,
      };
    }
    case 'theater':
      if (detectedKeywords.length > 0) {
        const modeWord = detectedKeywords[0].toLowerCase();
        if (modeWord === 'mode' || modeWord === 'mod' || modeWord === 'mood') {
          detectedKeywords.shift();
        }
      }
      return {
        command: 'theater',
      };
    case 'autoplay':
      if (detectedKeywords.length > 0) {
        const stateWord = detectedKeywords[0].toLowerCase();
        const onVariations = ['on', 'onn', 'awn'];
        const offVariations = ['off', 'of', 'awf'];
        
        if (onVariations.includes(stateWord)) {
          detectedKeywords.shift();
          return {
            command: 'autoplay',
            state: 'on',
          };
        } else if (offVariations.includes(stateWord)) {
          detectedKeywords.shift();
          return {
            command: 'autoplay',
            state: 'off',
          };
        }
        return {
          command: 'autoplay',
          state: 'toggle',
        };
      }
      return {
        command: 'autoplay',
        state: 'toggle',
      };
    default:
      break;
  }
  return null;
};

const pickBestUtteranceDetected = (utterances) => {
  console.log(`phrases detected: ${utterances}`);
  for (let i = 0; i < utterances.length; i++) {
    let currentUtterance = utterances[i];
    if (currentUtterance === 'quick paws') {
      currentUtterance = 'click pause';
    }
    const words = currentUtterance.split(' ');
    const firstWord = words[0].toLowerCase();
    
    let currentCommand = findMatchingCommand(firstWord);
    if (!currentCommand) {
      currentCommand = firstWord;
    }
    
    if (currentCommand === 'new' && words.length >= 3) {
      const tabWord = findMatchingCommand(words[1].toLowerCase()) || words[1].toLowerCase();
      const clickWord = findMatchingCommand(words[2].toLowerCase()) || words[2].toLowerCase();
      
      if ((tabWord === 'tab' || words[1].toLowerCase() === 'tab' || words[1].toLowerCase() === 'tap') &&
          (clickWord === 'click' || words[2].toLowerCase() === 'click' || words[2].toLowerCase() === 'clik' || words[2].toLowerCase() === 'klik')) {
        console.log(`command: ${currentUtterance}`);
        return currentUtterance;
      }
    }
    
    if (currentCommand === 'theater' && words.length >= 2) {
      const modeWord = words[1].toLowerCase();
      if (modeWord === 'mode' || modeWord === 'mod' || modeWord === 'mood') {
        console.log(`command: ${currentUtterance}`);
        return currentUtterance;
      }
    }
    
    if (currentCommand === 'autoplay' && words.length >= 2) {
      const stateWord = words[1].toLowerCase();
      const onVariations = ['on', 'onn', 'awn'];
      const offVariations = ['off', 'of', 'awf'];
      if (onVariations.includes(stateWord) || offVariations.includes(stateWord)) {
        console.log(`command: ${currentUtterance}`);
        return currentUtterance;
      }
    }
    
    if (currentCommand && (commands.includes(currentCommand) || findMatchingCommand(firstWord))) {
      console.log(`command: ${currentUtterance}`);
      return currentUtterance;
    }
  }
  return null;
};

export default {
  parse,
  pickBestUtteranceDetected,
};
