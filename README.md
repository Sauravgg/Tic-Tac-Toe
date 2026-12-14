# Tic-Tac-Toe

A browser-based Tic-Tac-Toe game with Player vs Player and Player vs Computer modes.

## Features

- Player vs Player and Player vs Computer.
- Easy (random), Medium (mixed), and Hard (minimax) AI difficulty.
- Hard AI evaluates future game states and cannot be beaten with optimal play.
- Prevents player input while the computer is taking its turn.
- Highlights winning cells and handles ties.
- Scoreboard persists locally between page refreshes.
- Optional Firebase/Firestore shared scoreboard integration.

## Run locally

Open `index.html` in a modern browser. The game and local scoreboard work without Firebase.

## Optional Firebase setup

1. Create a Firebase project and register a web app.
2. Enable **Authentication → Anonymous**.
3. Create a Cloud Firestore database.
4. Copy the web app configuration into `firebase-config.js` as the value of `window.TIC_TAC_TOE_FIREBASE_CONFIG`.
5. Review and deploy `firestore.rules` to that Firebase project.

The Firebase configuration is public client configuration, not a service-account credential. Never commit service-account keys or admin credentials.

### Security limitation

The optional shared scoreboard is a demonstration feature. Anonymous users can still submit score updates, so it is not tamper-proof and must not be used for prizes, rankings, or other trusted records. For a production leaderboard, route score submissions through a trusted backend that validates completed games.

If Firebase is not configured or unavailable, the game automatically uses browser `localStorage`.

## Score behavior

**Reset Game** clears only the current board. It intentionally keeps the accumulated scoreboard. Switching game mode or AI difficulty also starts a fresh board without erasing scores.
