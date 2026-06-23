# Dockers Daily V3.1 — Vercel-ready Android PWA

This version fixes Vercel deployment by using static files in `public/` plus serverless functions in `api/`.

## Deploy on Vercel

1. Upload this folder to GitHub. Make sure the repository root contains `package.json`, `vercel.json`, `public/`, `api/`, and `lib/`.
2. In Vercel, choose **New Project** and import that GitHub repository.
3. Framework Preset: **Other**.
4. Build Command: leave blank.
5. Output Directory: leave blank.
6. Install Command: leave blank or use `npm install`.
7. Add environment variables:

```env
MOCK_AI=true
```

For live AI later, change to:

```env
MOCK_AI=false
ANTHROPIC_API_KEY=your_key_here
ANTHROPIC_MODEL=claude-sonnet-4-6
```

8. Deploy. Open `/api/health` on the deployed URL to confirm it is working.
9. Open the main Vercel URL in Android Chrome and choose **Add to Home screen** or **Install app**.

## Common Not Found Fix

If Vercel shows Not Found, the files were probably uploaded inside an extra nested folder. The Vercel project root must directly contain `public`, `api`, `lib`, `package.json`, and `vercel.json`.

# Dockers Daily V3 — Android AI Intelligence Hub

A phone-first Progressive Web App for Fremantle Dockers daily content, built to run on Android through Chrome and install to the home screen.

## What is new in Version 3

- Android-ready PWA with manifest, service worker and home-screen install support
- Secure Node backend so AI keys are never exposed in the browser
- Daily briefing dashboard
- Feed filters: news, video, match, injury, trade, stats and opinion
- Match Centre with AI match preview and post-match review
- Watchlist for injuries, selection, trade and contracts
- Ladder/form module
- Player and fantasy focus
- Podcast/video watch
- AI tools for social posts, fantasy notes and weekly reports
- Local notification permission controls
- Mock mode for testing without an API key

## Requirements

Install Node.js LTS from https://nodejs.org.

Check installation:

```bash
node -v
npm -v
```

## Run locally

Extract the ZIP, then open a terminal in the app folder:

```bash
cd dockers-daily-app-v3
npm start
```

Open:

```text
http://localhost:3000
```

By default the app runs in mock mode so it works immediately.

## Use on an Android phone from your computer

1. Make sure your phone and computer are on the same Wi-Fi.
2. Start the app on your computer with `npm start`.
3. Find your computer IP address.
   - Windows: run `ipconfig` and look for IPv4 Address.
   - Mac: System Settings > Wi-Fi > Details, or run `ipconfig getifaddr en0`.
4. On Android Chrome, open:

```text
http://YOUR-COMPUTER-IP:3000
```

Example:

```text
http://192.168.1.15:3000
```

5. In Chrome, tap the three-dot menu and choose **Add to Home screen** or **Install app**.

## Enable live AI mode

Create a `.env` file in the project folder:

```env
MOCK_AI=false
ANTHROPIC_API_KEY=your_key_here
ANTHROPIC_MODEL=claude-sonnet-4-6
PORT=3000
```

Restart the app:

```bash
npm start
```

The backend will call Anthropic securely from the server. Do not put your API key into `public/index.html` or any frontend file.

## Deploy online for proper Android use

For everyday phone use, deploy the app online through a Node-compatible host such as Railway, Render, Fly.io or a VPS. Vercel can also work, but this project is currently structured as a single Node server.

Set these environment variables in your host:

```env
MOCK_AI=false
ANTHROPIC_API_KEY=your_key_here
ANTHROPIC_MODEL=claude-sonnet-4-6
```

Then open the deployed URL in Android Chrome and install it to the home screen.

## Important note about notifications

Version 3 includes local notification permission support. True scheduled push notifications, such as an automatic 7am briefing when the app is closed, require an online deployment plus a push notification service. This app is structured so that can be added later.
