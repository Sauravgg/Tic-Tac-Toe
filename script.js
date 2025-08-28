// Firebase config - REPLACE with your Firebase project settings from Firebase Console
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  // Include other config parameters as provided
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Firestore doc reference for scoreboard
const scoresDocRef = db.collection("ticTacToe").doc("scores");

const cells = document.querySelectorAll(".cell");
const statusText = document.getElementById("status");
const resetBtn = document.getElementById("resetBtn");
const modeSelect = document.getElementById("modeSelect");
const difficultySelect = document.getElementById("difficultySelect");

// Score Elements
const xWinsEl = document.getElementById("xWins");
const oWinsEl = document.getElementById("oWins");
const tiesEl = document.getElementById("ties");

let currentPlayer = "X";
let board = ["", "", "", "", "", "", "", "", ""];
let gameActive = true;
let gameMode = "pvp"; 
let difficulty = "hard"; // default Hard AI
let scores = { X: 0, O: 0, tie: 0 };

const winningConditions = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

// Load scores from Firestore on startup
async function loadScores() {
  try {
    const doc = await scoresDocRef.get();
    if (doc.exists) {
      scores = doc.data();
    } else {
      // Initialize scores doc if not present
      await scoresDocRef.set(scores);
    }
    updateScoreboard();
  } catch (error) {
    console.error("Error fetching scores:", error);
  }
}

// Update Firestore with new scores
async function updateScoresInFirestore() {
  try {
    await scoresDocRef.set(scores);
  } catch (error) {
    console.error("Error updating scores:", error);
  }
}

// Event listeners
cells.forEach(cell => cell.addEventListener("click", handleCellClick));
resetBtn.addEventListener("click", () => fullReset());
modeSelect.addEventListener("change", (e) => {
  gameMode = e.target.value;
  fullReset();
});
difficultySelect.addEventListener("change", (e) => {
  difficulty = e.target.value;
  fullReset();
});

// Handle cell click by a player
function handleCellClick(e) {
  const index = e.target.dataset.index;
  if (board[index] !== "" || !gameActive) return;

  makeMove(index, currentPlayer);

  if (gameMode === "ai" && gameActive && currentPlayer === "O") {
    // Slight delay for AI move
    setTimeout(() => {
      const aiMove = getAIMove();
      makeMove(aiMove, "O");
    }, 500);
  }
}

function makeMove(index, player) {
  board[index] = player;
  cells[index].textContent = player;
  checkWinner();
  if (gameActive) {
    currentPlayer = player === "X" ? "O" : "X";
    statusText.textContent = `Player ${currentPlayer}'s Turn`;
  }
}

function checkWinner() {
  let roundWon = false;
  let winningCombo = null;

  for (const condition of winningConditions) {
    const [a, b, c] = condition;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      roundWon = true;
      winningCombo = condition;
      break;
    }
  }

  if (roundWon) {
    statusText.textContent = `🎉 Player ${currentPlayer} Wins!`;
    gameActive = false;

    // Highlight winning cells
    if (winningCombo) {
      winningCombo.forEach(index => {
        cells[index].classList.add('winner');
      });
      
      // Add celebration effect
      setTimeout(() => {
        celebrateWin();
      }, 500);
    }

    scores[currentPlayer]++;
    updateScoreboard();
    updateScoresInFirestore();
  } else if (!board.includes("")) {
    statusText.textContent = "It's a Tie! 🤝";
    gameActive = false;

    scores.tie++;
    updateScoreboard();
    updateScoresInFirestore();
  }
}

function celebrateWin() {
  // Add a simple celebration effect
  const container = document.querySelector('.container');
  container.style.animation = 'celebrate 0.5s ease-in-out';
  setTimeout(() => {
    container.style.animation = '';
  }, 500);
}

// Add celebration animation to CSS
const celebrationCSS = `
@keyframes celebrate {
  0%, 100% { transform: scale(1); }
  25% { transform: scale(1.02); }
  50% { transform: scale(0.98); }
  75% { transform: scale(1.01); }
}

.winner-cell {
  background: linear-gradient(45deg, rgba(34, 197, 94, 0.3), rgba(34, 197, 94, 0.6)) !important;
  animation: pulse 1s ease-in-out infinite;
}
`;

// Inject celebration CSS
const style = document.createElement('style');
style.textContent = celebrationCSS;
document.head.appendChild(style);

function updateScoreboard() {
  xWinsEl.textContent = scores.X;
  oWinsEl.textContent = scores.O;
  tiesEl.textContent = scores.tie;
}

function resetGame() {
  currentPlayer = "X";
  board = ["", "", "", "", "", "", "", "", ""];
  gameActive = true;
  statusText.textContent = "Player X's Turn";
  cells.forEach(cell => {
    cell.textContent = "";
    cell.classList.remove('winner');
  });
}

// Full reset clears board and scores (sync Firebase)
function fullReset() {
  resetGame();
  scores = { X: 0, O: 0, tie: 0 };
  updateScoreboard();
  updateScoresInFirestore();
}

// AI logic based on difficulty level
function getAIMove() {
  const emptyIndices = board.map((val, idx) => (val === "" ? idx : null)).filter(i => i !== null);

  if (difficulty === "easy") {
    return emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  }
  if (difficulty === "medium") {
    return Math.random() > 0.5
      ? emptyIndices[Math.floor(Math.random() * emptyIndices.length)]
      : findBestMove(board);
  }
  // Hard difficulty uses Minimax
  return findBestMove(board);
}

// Minimax algorithm for the AI
function minimax(newBoard, player) {
  const availSpots = newBoard.map((val, idx) => (val === "" ? idx : null)).filter(i => i !== null);

  if (checkWinnerAI(newBoard, "X")) return { score: -10 };
  if (checkWinnerAI(newBoard, "O")) return { score: 10 };
  if (availSpots.length === 0) return { score: 0 };

  const moves = [];

  for (const i of availSpots) {
    const move = { index: i };
    newBoard[i] = player;

    if (player === "O") {
      move.score = minimax(newBoard, "X").score;
    } else {
      move.score = minimax(newBoard, "O").score;
    }

    newBoard[i] = "";
    moves.push(move);
  }

  let bestMove;
  if (player === "O") {
    let bestScore = -Infinity;
    for (let m = 0; m < moves.length; m++) {
      if (moves[m].score > bestScore) {
        bestScore = moves[m].score;
        bestMove = m;
      }
    }
  } else {
    let bestScore = Infinity;
    for (let m = 0; m < moves.length; m++) {
      if (moves[m].score < bestScore) {
        bestScore = moves[m].score;
        bestMove = m;
      }
    }
  }
  return moves[bestMove];
}

function findBestMove(board) {
  return minimax([...board], "O").index;
}

function checkWinnerAI(tempBoard, player) {
  return winningConditions.some(([a,b,c]) => tempBoard[a] === player && tempBoard[b] === player && tempBoard[c] === player);
}

// Load scoreboard from Firestore when the page loads
loadScores();
