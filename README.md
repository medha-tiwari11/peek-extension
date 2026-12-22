# PEEK — A Little More Room to Explore

A minimal browser extension that lets you preview, save, and organise interesting links without interrupting your browsing experience.

## Overview

Ever come across an interesting link while browsing, only to forget about it later?

PEEK makes discovering and collecting content easier. Hover over links to get a quick preview, save interesting pages for later, and organise your collection in one place.

## Features

- **Instant Link Previews:** Hover over links to preview their titles, descriptions, and available images without opening a new tab.
- **Save for Later:** Save interesting links directly from the preview card.
- **Personal Collection:** View, search, open, and remove saved links.
- **Custom Folders:** Organise saved links into folders of your choice.
- **Reading Tracker:** Track links as Unread, Reading, or Completed.
- **Smart Collections:** Automatically categorise links into topics using keyword-based classification.
- **Keyboard Shortcuts:** Use `Ctrl + K` or `/` to focus search and `Esc` to clear it.
- **Persistent Storage:** Keep saved links and folders available across browser sessions.

## Tech Stack

| Technology | Purpose |
|---|---|
| React | Popup interface |
| TypeScript | Application logic and type safety |
| Vite | Development and production builds |
| CSS | Styling and responsive interface |
| Chrome Extension API | Browser integration and local storage |
| JavaScript | Content scripts and background processing |
| Microlink API | Webpage metadata and preview retrieval |

## How It Works

1. The content script detects when a user hovers over a link.
2. The background service worker retrieves webpage metadata.
3. PEEK displays a preview card containing available information.
4. Users can save links directly from the preview.
5. Saved links are stored using Chrome's local storage API.
6. The popup provides tools to search, categorise, and manage the collection.

## Installation

### Run Locally

1. Clone the repository:

   ```bash
   git clone https://github.com/medha-tiwari11/peek-extension.git
   ```

2. Navigate into the project:

   ```bash
   cd peek-extension
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Build the extension:

   ```bash
   npm run build
   ```

5. Open `brave://extensions` or `chrome://extensions`.

6. Enable Developer Mode.

7. Select **Load unpacked** and choose the generated `dist` folder.

PEEK is now ready to use.

## Project Structure

```text
peek-extension/
├── public/
│   ├── background.js
│   ├── content.js
│   └── manifest.json
├── src/
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```

## Future Scope

- Improved webpage summarisation.
- More flexible smart categorisation.
- Export and import saved collections.
- Enhanced preview compatibility across websites.
- Additional customisation options.

## What I Learned

Building PEEK helped me explore browser extension architecture, React and TypeScript, Chrome storage APIs, background service workers, content scripts, asynchronous data retrieval, and frontend state management.

It also gave me practical experience integrating an external metadata service into a browser-based application.

---

**PEEK · A little more room to explore.**

Built with curiosity and code.
