# TOOLDOORS BUY&SELL

Run locally: install Node 18+, then `npm install` and `npm start`, open http://localhost:3000

Deploy: put the folder in a PRIVATE GitHub repo, create a Web Service on Render or Railway
(build: `npm install`, start: `npm start`), then open the link on your phone and use
"Add to Home Screen".

Where to change things
- Name, default coin, timeframes, refresh speed: public/config.js
- Colors: public/theme.css
- Logo and icons: public/logo.jpg, icon-192.png, icon-512.png
- Signal engine (private, server only): signals.js
- Whop subscription check: `requireAccess` in server.js (every API call passes through it)

Keep signals.js and server.js out of /public. Only the public folder is sent to browsers.

Live prices: candles tick in real time straight from Binance WebSocket in the browser. Buy/sell signals are computed on the server and refresh the moment a candle closes.
