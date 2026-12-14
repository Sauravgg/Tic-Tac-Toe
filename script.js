(() => {
"use strict";
const KEY="tic-tac-toe-scores:v1", DEFAULT={X:0,O:0,tie:0};
const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const cells=[...document.querySelectorAll(".cell")], status=document.getElementById("status");
const reset=document.getElementById("resetBtn"), mode=document.getElementById("modeSelect"), level=document.getElementById("difficultySelect");
const xEl=document.getElementById("xWins"), oEl=document.getElementById("oWins"), tieEl=document.getElementById("ties");
let player="X", board=Array(9).fill(""), active=true, thinking=false, gameMode=mode.value, difficulty=level.value;
let scores={...DEFAULT}, scoresRef=null, round=0;
function normalize(s){return {X:Number.isInteger(s&&s.X)&&s.X>=0?s.X:0,O:Number.isInteger(s&&s.O)&&s.O>=0?s.O:0,tie:Number.isInteger(s&&s.tie)&&s.tie>=0?s.tie:0};}
function paintScores(){xEl.textContent=scores.X;oEl.textContent=scores.O;tieEl.textContent=scores.tie;}
function saveLocal(){try{localStorage.setItem(KEY,JSON.stringify(scores));}catch(e){console.warn("Local score save failed",e);}}
function loadLocal(){try{scores=normalize(JSON.parse(localStorage.getItem(KEY)||"null"));}catch(e){scores={...DEFAULT};}paintScores();}
async function initFirebase(){
 const cfg=window.TIC_TAC_TOE_FIREBASE_CONFIG;
 if(!cfg||!cfg.apiKey||!cfg.projectId||!window.firebase||!firebase.auth||!firebase.firestore)return;
 try{
  if(!firebase.apps.length)firebase.initializeApp(cfg);
  await firebase.auth().signInAnonymously();
  scoresRef=firebase.firestore().collection("ticTacToe").doc("scores");
  scoresRef.onSnapshot(s=>{
   if(!s.exists){scoresRef.set({...DEFAULT}).catch(console.error);return;}
   scores=normalize(s.data());paintScores();saveLocal();
  },e=>{status.textContent="Cloud sync unavailable; local scores remain active.";console.error(e);});
 }catch(e){scoresRef=null;console.warn("Firebase unavailable; using local scores.",e);}
}
function record(key){
 scores[key]++;paintScores();saveLocal();
 if(scoresRef)scoresRef.set({[key]:firebase.firestore.FieldValue.increment(1)},{merge:true})
  .catch(e=>{status.textContent="Cloud update failed; result saved locally.";console.error(e);});
}
function winner(state){
 for(const [a,b,c] of wins)if(state[a]&&state[a]===state[b]&&state[a]===state[c])return {player:state[a],cells:[a,b,c]};
 return null;
}
function paintBoard(){
 cells.forEach((cell,i)=>{
  const v=board[i];cell.textContent=v;cell.classList.toggle("x",v==="X");cell.classList.toggle("o",v==="O");
  cell.disabled=!!v||!active||thinking||(gameMode==="ai"&&player!=="X");
  cell.setAttribute("aria-label",v?"Cell "+(i+1)+": "+v:"Cell "+(i+1)+", empty");
 });
}
function move(i,who){
 if(!active||board[i]||!Number.isInteger(i)||i<0||i>8)return false;
 board[i]=who;const result=winner(board);
 if(result){active=false;status.textContent="Player "+result.player+" wins!";result.cells.forEach(n=>cells[n].classList.add("winner"));record(result.player);}
 else if(board.every(Boolean)){active=false;status.textContent="It's a tie!";record("tie");}
 else{player=who==="X"?"O":"X";status.textContent="Player "+player+"'s turn";}
 paintBoard();return true;
}
function available(state){return state.map((v,i)=>v===""?i:null).filter(i=>i!==null);}
function minimax(state,who,depth){
 const w=winner(state);if(w&&w.player==="O")return {score:10-depth};if(w&&w.player==="X")return {score:depth-10};
 const spots=available(state);if(!spots.length)return {score:0};
 let best={score:who==="O"?-Infinity:Infinity,index:spots[0]};
 for(const i of spots){state[i]=who;const score=minimax(state,who==="O"?"X":"O",depth+1).score;state[i]="";
  if((who==="O"&&score>best.score)||(who==="X"&&score<best.score))best={score,index:i};}
 return best;
}
function aiMove(){
 const spots=available(board);if(!spots.length)return null;
 if(difficulty==="easy"||(difficulty==="medium"&&Math.random()<.5))return spots[Math.floor(Math.random()*spots.length)];
 return minimax([...board],"O",0).index;
}
function clickCell(event){
 if(!active||thinking||(gameMode==="ai"&&player!=="X"))return;
 if(!move(Number(event.currentTarget.dataset.index),player))return;
 if(gameMode==="ai"&&active&&player==="O"){
  thinking=true;paintBoard();status.textContent="Computer is thinking…";const current=round;
  window.setTimeout(()=>{if(current!==round||!active)return;const i=aiMove();thinking=false;if(i!==null)move(i,"O");paintBoard();},350);
 }
}
function resetBoard(){
 round++;player="X";board=Array(9).fill("");active=true;thinking=false;status.textContent="Player X's turn";
 cells.forEach(c=>c.classList.remove("winner"));paintBoard();
}
cells.forEach(c=>c.addEventListener("click",clickCell));
reset.addEventListener("click",resetBoard);
mode.addEventListener("change",()=>{gameMode=mode.value;resetBoard();});
level.addEventListener("change",()=>{difficulty=level.value;resetBoard();});
loadLocal();resetBoard();initFirebase();
})();