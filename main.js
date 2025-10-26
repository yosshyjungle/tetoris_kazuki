// シンプルなテトリス実装（純粋なJavaScript）
const canvas = document.getElementById('game');
const context = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const restartBtn = document.getElementById('restart');

const COLS = 10;
const ROWS = 20;
const BLOCK = 24; // px

canvas.width = COLS * BLOCK;
canvas.height = ROWS * BLOCK;
context.scale(1,1);

function createMatrix(w,h){
  const m = [];
  while(h--) m.push(new Array(w).fill(0));
  return m;
}

const colors = [null,'#FF5733','#33C3FF','#FFD233','#7BFF33','#C833FF','#FF33A6','#33FFD1'];

const tetrominoes = {
  I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
  J: [[2,0,0],[2,2,2],[0,0,0]],
  L: [[0,0,3],[3,3,3],[0,0,0]],
  O: [[4,4],[4,4]],
  S: [[0,5,5],[5,5,0],[0,0,0]],
  T: [[0,6,0],[6,6,6],[0,0,0]],
  Z: [[7,7,0],[0,7,7],[0,0,0]]
};

function drawMatrix(matrix, offset){
  matrix.forEach((row,y) => {
    row.forEach((value,x) => {
      if(value){
        context.fillStyle = colors[value];
        context.fillRect((x+offset.x)*BLOCK, (y+offset.y)*BLOCK, BLOCK-1, BLOCK-1);
      }
    });
  });
}

function rotate(matrix, dir){
  for(let y=0;y<matrix.length;y++){
    for(let x=0;x<y;x++){
      [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
    }
  }
  if(dir>0) matrix.forEach(row => row.reverse());
  else matrix.reverse();
  return matrix;
}

function collide(arena, player){
  const [m, o] = [player.matrix, player.pos];
  for(let y=0;y<m.length;y++){
    for(let x=0;x<m[y].length;x++){
      if(m[y][x] !== 0 && (arena[y+o.y] && arena[y+o.y][x+o.x]) !== 0){
        return true;
      }
    }
  }
  return false;
}

function merge(arena, player){
  player.matrix.forEach((row,y)=>{
    row.forEach((value,x)=>{
      if(value) arena[y+player.pos.y][x+player.pos.x] = value;
    });
  });
}

function createPiece(type){
  const matrix = tetrominoes[type];
  // deep copy
  return matrix.map(row=>row.slice());
}

function arenaSweep(){
  let rowCount = 0;
  outer: for(let y = arena.length -1; y>0; --y){
    for(let x=0;x<arena[y].length; ++x){
      if(arena[y][x] === 0) continue outer;
    }
    const row = arena.splice(y,1)[0].fill(0);
    arena.unshift(row);
    ++y;
    rowCount++;
  }
  if(rowCount){
    player.score += rowCount * 100;
    scoreEl.textContent = player.score;
  }
}

function draw(){
  context.fillStyle = '#071224';
  context.fillRect(0,0,canvas.width,canvas.height);
  drawMatrix(arena, {x:0,y:0});
  drawMatrix(player.matrix, player.pos);
}

function update(time = 0){
  const delta = time - lastTime;
  lastTime = time;
  dropCounter += delta;
  if(dropCounter > dropInterval){
    playerDrop();
  }
  draw();
  requestAnimationFrame(update);
}

function playerDrop(){
  player.pos.y++;
  if(collide(arena, player)){
    player.pos.y--;
    merge(arena, player);
    resetPlayer();
    arenaSweep();
    if(collide(arena, player)){
      // game over
      arena.forEach(row=>row.fill(0));
      player.score = 0;
      scoreEl.textContent = player.score;
    }
  }
  dropCounter = 0;
}

function playerMove(dir){
  player.pos.x += dir;
  if(collide(arena, player)) player.pos.x -= dir;
}

function playerRotate(dir){
  const pos = player.pos.x;
  rotate(player.matrix, dir);
  let offset = 1;
  while(collide(arena, player)){
    player.pos.x += offset;
    offset = -(offset + (offset>0?1:-1));
    if(offset > player.matrix[0].length){
      rotate(player.matrix, -dir);
      player.pos.x = pos;
      return;
    }
  }
}

function randomPiece(){
  const pieces = 'IJLOSTZ';
  return createPiece(pieces[pieces.length * Math.random() | 0]);
}

function resetPlayer(){
  player.matrix = randomPiece();
  player.pos.y = 0;
  player.pos.x = (Math.floor(COLS/2) - Math.floor(player.matrix[0].length / 2));
}

document.addEventListener('keydown', event => {
  // デバッグ: 押されたキーを確認（DevTools のコンソールで確認できます）
  console.debug('keydown:', event.key, event.code);
  const k = event.key || event.code;
  // いくつかの環境で key の表記が異なることがあるため、複数表記に対応
  // ユーザー要望: 左 = 'a', 右 = 'd'
  if(k === 'ArrowLeft' || k === 'Left' || k === 'a' || k === 'A' || event.code === 'KeyA'){
    event.preventDefault();
    playerMove(-1);
  } else if(k === 'ArrowRight' || k === 'Right' || k === 'd' || k === 'D' || event.code === 'KeyD'){
    event.preventDefault();
    playerMove(1);
  } else if(k === 'ArrowDown' || k === 'Down' || k === 's' || k === 'S' || event.code === 'KeyS'){
    event.preventDefault();
    playerDrop();
  } else if(k === 'r' || k === 'R' || event.code === 'KeyR'){
    // 回転: 'r' キーでも回転できるようにする
    event.preventDefault();
    playerRotate(1);
  } else if(k === 'ArrowUp' || k === 'Up'){
    event.preventDefault();
    playerRotate(1);
  } else if(event.code === 'Space' || event.key === ' '){
    event.preventDefault();
    // hard drop
    while(!collide(arena, player)) player.pos.y++;
    player.pos.y--;
    merge(arena, player);
    resetPlayer();
    arenaSweep();
    dropCounter = 0;
  }
});

restartBtn.addEventListener('click', ()=>{
  arena.forEach(row=>row.fill(0));
  player.score = 0;
  scoreEl.textContent = 0;
  resetPlayer();
});

// 初期化
const arena = createMatrix(COLS, ROWS);
const player = {pos: {x:0,y:0}, matrix: null, score: 0};
let dropCounter = 0;
let dropInterval = 1000; // 1秒ごとに1行落下
let lastTime = 0;

resetPlayer();
update();
