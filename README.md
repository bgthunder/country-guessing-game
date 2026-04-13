# Country Guess Game

A browser-based country quiz game powered by API Ninjas country endpoints.

## Overview

Guess the correct country from multiple-choice options based on the selected difficulty mode.

- Easy: flag + facts
- Medium: facts only (no flag)
- Hard: population only

Each session runs for 10 rounds, tracks score and timer, and shows a final scoreboard at the end.

## Screenshots

### Home Screen

![Home Screen](images/demo1.png)

### Game Interface

![Game Interface](images/demo2.png)

### Final Scoreboard

![Final Scoreboard](images/demo3.png)

## Features

- Multiple-choice country guessing
- 3 difficulty levels (Easy, Medium, Hard)
- No repeated question country in the same session
- Fixed 10-round game sessions
- Live session timer
- Final results view with score, accuracy, and completion time
- Responsive UI with a custom background image

## Project Structure

- `index.html` - App layout and game sections
- `style.css` - Styling, layout, and responsive behavior
- `script.js` - Game logic, API calls, rounds, timer, and scoreboard flow
- `config.js` - API configuration (contains local API key)
- `images/` - Background and demo images

## Setup

1. Get an API key from API Ninjas.
2. Open `config.js` and set your key:

```js
const API_KEY = "YOUR_API_KEY_HERE";
const API_BASE_URL = "https://api.api-ninjas.com/v1";
```

3. Open `index.html` in a browser.
4. Select a difficulty and click Start Game.

## Security Note

- `config.js` is listed in `.gitignore` so API secrets stay local.
- If a key has ever been exposed, rotate it and replace it in `config.js`.

## Credits

Made with ❤️ by bgthunder.
