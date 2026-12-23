<div align="center">

<img src="icons/icon.svg" width="112" alt="Icon: orange sound bars with a green status dot">

# YouTube Music Discord Presence

Show what you're playing on YouTube Music as your Discord status.

</div>

<p align="center">
  <img src="docs/preview.png" width="720" alt="A profile card showing the song title, artist, cover art, progress bar and a Play on YouTube Music button">
</p>
<p align="center"><sub>Illustration with a made-up user and song. Discord's own layout may differ slightly.</sub></p>

## Features

- Song title, artist, cover art and a live progress bar
- A "Play on YouTube Music" button that others can click
- Clears when you pause, during ads and when you close the tab
- Runs in the background and can start with Windows
- Light: about 0.1% of one CPU core and 54 MB of memory in a one-minute test
- No packages to install besides Node.js

## Requirements

- Windows. Mac and Linux also work, without the background mode and autostart scripts.
- The Discord **desktop** app. Discord in a browser doesn't work.
- Chrome, Edge, Brave or another Chromium browser
- [Node.js](https://nodejs.org) 18 or newer

## Installation

### 1. Create a Discord application

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) and choose **New Application**.
2. Name it `YouTube Music`. Discord shows this name after "Listening to".
3. On the **General Information** page, copy the **Application ID**.
4. Optional: upload [`icons/discord-app-icon.png`](icons/discord-app-icon.png) as the app icon.

You don't need a bot, a token or a client secret.

### 2. Add your Application ID

Download this project. In the `helper` folder, copy `config.example.json`, name the copy `config.json`, and put your ID between the quotes:

```json
{
  "clientId": "YOUR_APPLICATION_ID",
  "port": 47823,
  "showButton": true
}
```

### 3. Load the browser extension

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked** and select the `extension` folder.
3. Reload any YouTube Music tab that is already open.

<p align="center">
  <img src="docs/load-extension.png" width="760" alt="The Chrome extensions page with Developer mode marked 1 and Load unpacked marked 2">
</p>

### 4. Start the helper

Double-click `autostart-on.bat`. The helper starts right away, and again each time you sign in to Windows. The window closes by itself.

<p align="center">
  <img src="docs/start-helper.png" width="680" alt="Illustration of the messages: Autostart is on. The helper is running in the background.">
</p>

Play a song and check your Discord profile.

| Script | What it does |
| --- | --- |
| `autostart-on.bat` | Starts the helper and turns on autostart |
| `autostart-off.bat` | Stops the helper and turns off autostart |
| `start.bat` | Starts the helper in the background once |
| `stop.bat` | Stops the helper |

On Mac or Linux, run `npm start` and keep the terminal open.

## Settings

Edit `helper/config.json`, then run `stop.bat` and `start.bat`.

| Setting | Default | Description |
| --- | --- | --- |
| `clientId` | empty | Your Discord Application ID |
| `port` | `47823` | Local port for the helper. If you change it, also change it in `extension/background.js`. |
| `showButton` | `true` | Shows the "Play on YouTube Music" button |

## How it works

```mermaid
flowchart LR
  A[YouTube Music tab] --> B[Browser extension]
  B -->|this computer only| C[Helper]
  C -->|local connection| D[Discord desktop app]
```

A browser extension can't reach the Discord app directly, so it sends the current song to a small helper on the same computer. The helper passes it on to Discord.

## Privacy

- The extension only runs on `music.youtube.com`.
- The helper only accepts connections from your own computer, and rejects requests from web pages.
- Song details go to the helper and to Discord, nowhere else. There is no tracking.
- `helper/config.json` and `helper/helper.log` are ignored by Git, so your ID and Discord username stay out of the repository.

## Troubleshooting

| Problem | Try this |
| --- | --- |
| Nothing shows on Discord | In Discord's User Settings, open **Activity Privacy** and turn on activity sharing. |
| Still nothing | Open `helper/helper.log`. It should say "Connected to Discord", then "Playing: ...". |
| The log has no "Playing" line | Reload the YouTube Music tab and check that the extension is on. |
| "Discord refused the connection" | Check the Application ID in `helper/config.json`. |
| Autostart stopped working | If you moved the project folder, run `autostart-on.bat` again. |
| You can't see the button | Discord may hide it on your own profile. Ask a friend to check. |

## Development

```bash
npm start   # run the helper in this terminal
npm test    # run the tests
```

```text
extension/   Browser extension (Manifest V3)
helper/      Local helper and Discord connection
icons/       App icon files
docs/        README images
test/        Tests
```

---

This is an unofficial project. It isn't affiliated with or endorsed by YouTube, Google or Discord.
