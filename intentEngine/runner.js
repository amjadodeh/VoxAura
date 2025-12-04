import open from '../intents/open/index.js';
import click from '../intents/click/index.js';
import newTabClick from '../intents/newtabclick/index.js';
import navigation from '../intents/navigation/index.js';
import scroll from '../intents/scroll/index.js';
import handleMediaCommand from '../intents/media/index.js';
import theater from '../intents/theater/index.js';
import search from '../intents/search/index.js';
import autoplay from '../intents/autoplay/index.js';
import like from '../intents/like/index.js';
import dislike from '../intents/dislike/index.js';
import intentParser from './parser.js';
import { STATES } from '../constants.js';

const run = (utterance) => {
  console.log(utterance);
  const intent = intentParser.parse(utterance);
  if (intent === null) {
    const msg = new SpeechSynthesisUtterance(STATES.ERROR);
    window.speechSynthesis.speak(msg);
  }

  const { command, detectedKeywords, state } = intent;
  switch (command) {
    case 'open':
      open(detectedKeywords);
      break;
    case 'click':
      click(detectedKeywords);
      break;
    case 'newTabClick':
      newTabClick(detectedKeywords);
      break;
    case 'scroll':
      scroll(detectedKeywords);
      break;
    case 'go':
      if (detectedKeywords[0] === 'back') {
        navigation.back();
      } else if (detectedKeywords[0] === 'forward') {
        navigation.forward();
      }
      break;
    case 'close':
      navigation.close();
      break;
    case 'reload':
      navigation.reload();
      break;
    case 'rewind':
    case 'skip':
    case 'play':
    case 'pause':
      handleMediaCommand(command);
      break;
    case 'focus':
      if (detectedKeywords[0] === 'next') {
        navigation.focusNextTab();
      } else if (detectedKeywords[0] === 'previous') {
        navigation.focusPreviousTab();
      }
      break;
    case 'theater':
      theater();
      break;
    case 'search':
      search(detectedKeywords);
      break;
    case 'autoplay':
      autoplay(intent.state || 'toggle');
      break;
    case 'like':
      like();
      break;
    case 'dislike':
      dislike();
      break;
    default:
      break;
  }
};

export default {
  run,
};
