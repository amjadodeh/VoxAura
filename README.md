# VoxAura

VoxAura is a voice activated way to navigate the Chrome browser.

- <a href="#Download">Download</a>
- <a href="#UserGuide">User Guide</a>
- <a href="#Developing">Development Guide</a>

<a name="Download"></a>

# Download

You can install the extension by loading it as an unpacked extension in Chrome.

<a name="UserGuide"></a>

# User Guide

The following commands are currently supported:

- **Open**  
  Opens the first DuckDuckGo search result that best matches the words spoken after the "open" command. Uses DuckDuckGo (a private and secure search engine) to search and automatically navigates to the first result.  
  Examples: "Open News", "Open Youtube", "Open Netflix".

- **Click**  
  Tries to click anything that approximately matches the words spoken after the "click" command. Uses fuzzy matching to find elements even if words are slightly misheard.  
  Examples: "Click Sign-In", "Click the title of a video", "Click a Netflix profile".

- **New Tab Click**  
  Clicks a link or button and opens it in a new tab without focusing the new tab (similar to middle-clicking).  
  Examples: "New Tab Click News Article", "New Tab Click Video Title".

- **Close**  
  Closes current tab. Useful if a mistake or unintended tab is opened.  
  Example: "Close"

- **Reload**  
  Reloads the current page.  
  Example: "Reload" or "Reload Page"

- **Scroll**  
  Scrolls the page up/down/left/right.  
  Examples: "Scroll Down", "Scroll Up", "Scroll Left", "Scroll Right".

- **Media Controls for Video**  
  Controls video playback on any video site (YouTube, Netflix, etc.).
- **Play**: Resumes video playback if paused
- **Pause**: Pauses the currently playing video
- **Skip**: Skips forward 10 seconds
- **Rewind**: Rewinds 10 seconds  
  Examples: "Play", "Pause", "Skip", "Rewind"

- **Focus Next Tab**  
  Navigates to the next tab in the current window.  
  Example: "Focus Next Tab"

- **Focus Previous Tab**  
  Navigates to the previous tab in the current window.  
  Example: "Focus Previous Tab"

- **Go back**  
  Hits the browser back button.  
  Example: "Go Back"

- **Go forward**  
  Hits the browser forward button.  
  Example: "Go Forward"

- **Theater Mode**  
  Toggles theater mode on YouTube. Only works when viewing YouTube videos.  
  Example: "Theater Mode" or "Theater"

- **Search**  
  Activates the voice search button on YouTube. Only works when viewing YouTube.  
  Example: "Search"

- **Autoplay**  
  Toggles autoplay on or off for YouTube. Only works when viewing YouTube.  
  Examples: "Autoplay On", "Autoplay Off", "Autoplay"

- **Like**  
  Toggles the like button on YouTube videos and Shorts. If the video is already liked, saying "Like" again will unlike it. Only works when viewing YouTube.  
  Example: "Like"

- **Dislike**  
  Toggles the dislike button on YouTube videos and Shorts. If the video is already disliked, saying "Dislike" again will remove the dislike. Only works when viewing YouTube.  
  Example: "Dislike"

Note that the interface currently handles _one command at a time_, therefore, each command will need to invoke the interface again separately.

For accessibility use cases, it is recommended that passwords be saved for the most commonly used websites to improve the overall user experience.

<a name="Developing"></a>

# Development Guide

To set up and use the extension:

1. Ensure you have [nodejs](https://nodejs.org/en/download/).
2. Clone the project and run:

- `npm install`
- `npm run build` (required - converts JSX files to JavaScript that the extension can use)

3. Load the project directory as an unpacked chrome extension by:

- Going to `chrome://extensions`
- Toggle on "developer mode" in the top right corner of the page
- Click the "Load unpacked" button on the top left and point to the directory you cloned in step 2.

4. If you are making `.jsx` changes, you can run the watch command to automatically convert your `.jsx` changes to loadable `.js` files:

- `npm run watch`

The **entry point** for all voice commands is located in the background script (`background.js`).

Logging from extension side javascript is viewable by inspecting the `background.html` view from the extension entry under `chrome://extensions`. Note that developer mode must be enabled.

For injected content scripts, logging is viewable by opening the regular developer tools on the webpage the content script was injected into.

Note, the extension currently utilizes a few external dependencies:

- Speech recognition with [Vosk](https://alphacephei.com/vosk/) (offline). Continuously listens for commands without requiring a wakeword.

- Fuzzy search powered by [fuse](https://fusejs.io/). Enables approximate matching of clickable elements even when speech recognition isn't perfect.
