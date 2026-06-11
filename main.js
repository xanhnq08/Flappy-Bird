const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const GAME_STATE = {
  READY: "ready",
  PLAYING: "playing",
  GAME_OVER: "gameOver"
};

let gameState = GAME_STATE.READY;

const config = {
  gravity: 0.25,
  jumpForce: -4.6,
  pipeSpeed: 2,
  pipeGap: 105,
  pipeDistance: 165,
  groundHeight: 112
};

let score = 0;
let bestScore = Number(localStorage.getItem("flappyBestScore")) || 0;

let frame = 0;
let groundX = 0;

const bird = {
  x: 60,
  y: 220,
  width: 34,
  height: 24,
  velocity: 0,
  frameIndex: 0,
  color: "yellow"
};

let pipes = [];
let currentPipeColor = "green";
let currentBackground = "day";

const assets = {
  backgrounds: {
    day: loadImage("./assets/backgrounds/background-day.png"),
    night: loadImage("./assets/backgrounds/background-night.png")
  },

  birds: {
    yellow: [
      loadImage("./assets/birds/yellowbird-upflap.png"),
      loadImage("./assets/birds/yellowbird-midflap.png"),
      loadImage("./assets/birds/yellowbird-downflap.png")
    ],
    red: [
      loadImage("./assets/birds/redbird-upflap.png"),
      loadImage("./assets/birds/redbird-midflap.png"),
      loadImage("./assets/birds/redbird-downflap.png")
    ],
    blue: [
      loadImage("./assets/birds/bluebird-upflap.png"),
      loadImage("./assets/birds/bluebird-midflap.png"),
      loadImage("./assets/birds/bluebird-downflap.png")
    ]
  },

  pipes: {
    green: loadImage("./assets/pipes/pipe-green.png"),
    red: loadImage("./assets/pipes/pipe-red.png")
  },

  base: loadImage("./assets/pipes/base.png"),

  ui: {
    message: loadImage("./assets/ui/message.png"),
    gameOver: loadImage("./assets/ui/gameover.png"),
    numbers: [
      loadImage("./assets/ui/0.png"),
      loadImage("./assets/ui/1.png"),
      loadImage("./assets/ui/2.png"),
      loadImage("./assets/ui/3.png"),
      loadImage("./assets/ui/4.png"),
      loadImage("./assets/ui/5.png"),
      loadImage("./assets/ui/6.png"),
      loadImage("./assets/ui/7.png"),
      loadImage("./assets/ui/8.png"),
      loadImage("./assets/ui/9.png")
    ]
  },

  audio: {
    wing: loadAudio("./assets/audio/wing.wav"),
    point: loadAudio("./assets/audio/point.wav"),
    hit: loadAudio("./assets/audio/hit.wav"),
    die: loadAudio("./assets/audio/die.wav")
  }
};

let assetsLoaded = false;
let assetsLoadedCount = 0;
let totalAssets = 0;

function loadImage(src) {
  const img = new Image();
  img.src = src;
  totalAssets++;
  
  img.onerror = () => {
    console.warn(`Failed to load image: ${src}`);
    assetsLoadedCount++;
  };
  
  img.onload = () => {
    assetsLoadedCount++;
    if (assetsLoadedCount === totalAssets) {
      assetsLoaded = true;
    }
  };
  
  return img;
}

function loadAudio(src) {
  const audio = new Audio(src);
  audio.preload = "auto";
  totalAssets++;
  
  audio.onerror = () => {
    console.warn(`Failed to load audio: ${src}`);
    assetsLoadedCount++;
  };
  
  audio.canplay = () => {
    assetsLoadedCount++;
    if (assetsLoadedCount === totalAssets) {
      assetsLoaded = true;
    }
  };
  
  return audio;
}

function playSound(name) {
  if (!assetsLoaded) return; // Không phát âm thanh nếu assets chưa tải
  
  const sound = assets.audio[name];

  if (!sound) return;

  try {
    sound.currentTime = 0;
    const playPromise = sound.play();
    
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Trình duyệt có thể chặn audio nếu user chưa tương tác
      });
    }
  } catch (error) {
    console.warn(`Failed to play sound: ${name}`, error);
  }
}

function randomChoice(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function setupNewGame() {
  score = 0;
  frame = 0;
  groundX = 0;

  bird.x = 60;
  bird.y = 220;
  bird.velocity = 0;
  bird.frameIndex = 0;

  bird.color = randomChoice(["yellow", "red", "blue"]);
  currentPipeColor = randomChoice(["green", "red"]);
  currentBackground = randomChoice(["day", "night"]);

  pipes = [];
  createInitialPipes();

  gameState = GAME_STATE.READY;
}

function startGame() {
  score = 0;

  bird.y = 220;
  bird.velocity = 0;

  pipes = [];
  createInitialPipes();

  gameState = GAME_STATE.PLAYING;
}

function createInitialPipes() {
  pipes.push(createPipe(WIDTH + 40));
  pipes.push(createPipe(WIDTH + 40 + config.pipeDistance));
}

function createPipe(x) {
  const minTopHeight = 50;
  const maxTopHeight = HEIGHT - config.groundHeight - config.pipeGap - 60;
  const topHeight = randomNumber(minTopHeight, maxTopHeight);

  return {
    x,
    width: 52,
    topHeight,
    bottomY: topHeight + config.pipeGap,
    passed: false
  };
}

function randomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function jump() {
  if (gameState === GAME_STATE.READY) {
    startGame();
    bird.velocity = config.jumpForce;
    playSound("wing");
    return;
  }

  if (gameState === GAME_STATE.PLAYING) {
    bird.velocity = config.jumpForce;
    playSound("wing");
    return;
  }

  if (gameState === GAME_STATE.GAME_OVER) {
    setupNewGame();
  }
}

function update() {
  frame++;

  updateBirdAnimation();
  updateGround();

  if (gameState !== GAME_STATE.PLAYING) return;

  updateBird();
  updatePipes();
  checkScore();
  checkCollision();
}

function updateBirdAnimation() {
  if (frame % 8 === 0) {
    bird.frameIndex++;
    bird.frameIndex %= 3;
  }
}

function updateGround() {
  groundX -= config.pipeSpeed;

  if (groundX <= -WIDTH) {
    groundX = 0;
  }
}

function updateBird() {
  bird.velocity += config.gravity;
  bird.y += bird.velocity;
}

function updatePipes() {
  pipes.forEach(pipe => {
    pipe.x -= config.pipeSpeed;
  });

  if (pipes.length > 0 && pipes[0].x + pipes[0].width < 0) {
    pipes.shift();
  }

  const lastPipe = pipes[pipes.length - 1];

  if (lastPipe && lastPipe.x < WIDTH - config.pipeDistance) {
    pipes.push(createPipe(WIDTH + 20));
  }
}

function checkScore() {
  pipes.forEach(pipe => {
    if (!pipe.passed && pipe.x + pipe.width < bird.x) {
      pipe.passed = true;
      score++;
      playSound("point");
    }
  });
}

function checkCollision() {
  const groundY = HEIGHT - config.groundHeight;

  if (bird.y + bird.height >= groundY) {
    bird.y = groundY - bird.height;
    endGame();
    return;
  }

  if (bird.y <= 0) {
    bird.y = 0;
    endGame();
    return;
  }

  for (const pipe of pipes) {
    const topPipe = {
      x: pipe.x,
      y: 0,
      width: pipe.width,
      height: pipe.topHeight
    };

    const bottomPipe = {
      x: pipe.x,
      y: pipe.bottomY,
      width: pipe.width,
      height: HEIGHT - config.groundHeight - pipe.bottomY
    };

    if (isColliding(bird, topPipe) || isColliding(bird, bottomPipe)) {
      endGame();
      return;
    }
  }
}

function isColliding(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function endGame() {
  if (gameState === GAME_STATE.GAME_OVER) return;

  gameState = GAME_STATE.GAME_OVER;

  playSound("hit");

  setTimeout(() => {
    playSound("die");
  }, 180);

  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("flappyBestScore", String(bestScore));
  }
}

function draw() {
  drawBackground();
  drawPipes();
  drawBase();
  drawBird();

  if (gameState === GAME_STATE.READY) {
    drawReadyScreen();
  }

  if (gameState === GAME_STATE.PLAYING) {
    drawScore(score, WIDTH / 2, 45);
  }

  if (gameState === GAME_STATE.GAME_OVER) {
    drawGameOverScreen();
  }
}

function drawBackground() {
  const bg = assets.backgrounds[currentBackground];

  ctx.drawImage(bg, 0, 0, WIDTH, HEIGHT);
}

function drawPipes() {
  const pipeImg = assets.pipes[currentPipeColor];

  pipes.forEach(pipe => {
    drawTopPipe(pipeImg, pipe);
    drawBottomPipe(pipeImg, pipe);
  });
}

function drawTopPipe(pipeImg, pipe) {
  ctx.save();

  ctx.translate(pipe.x + pipe.width / 2, pipe.topHeight / 2);
  ctx.scale(1, -1);

  ctx.drawImage(
    pipeImg,
    -pipe.width / 2,
    -pipe.topHeight / 2,
    pipe.width,
    pipe.topHeight
  );

  ctx.restore();
}

function drawBottomPipe(pipeImg, pipe) {
  const bottomHeight = HEIGHT - config.groundHeight - pipe.bottomY;

  ctx.drawImage(
    pipeImg,
    pipe.x,
    pipe.bottomY,
    pipe.width,
    bottomHeight
  );
}

function drawBase() {
  const baseY = HEIGHT - config.groundHeight;

  ctx.drawImage(assets.base, groundX, baseY, WIDTH, config.groundHeight);
  ctx.drawImage(assets.base, groundX + WIDTH, baseY, WIDTH, config.groundHeight);
}

function drawBird() {
  const birdImg = assets.birds[bird.color][bird.frameIndex];

  const centerX = bird.x + bird.width / 2;
  const centerY = bird.y + bird.height / 2;

  const rotation = getBirdRotation();

  ctx.save();

  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);

  ctx.drawImage(
    birdImg,
    -bird.width / 2,
    -bird.height / 2,
    bird.width,
    bird.height
  );

  ctx.restore();
}

function getBirdRotation() {
  if (gameState === GAME_STATE.READY) {
    return 0;
  }

  const angle = bird.velocity * 0.08;

  return Math.max(-0.5, Math.min(angle, 1.2));
}

function drawReadyScreen() {
  const messageWidth = 184;
  const messageHeight = 267;

  ctx.drawImage(
    assets.ui.message,
    WIDTH / 2 - messageWidth / 2,
    85,
    messageWidth,
    messageHeight
  );

  drawReadyBestScore();
}

function drawReadyBestScore() {
  ctx.save();

  const panelX = WIDTH / 2 - 85;
  const panelY = 370;
  const panelW = 170;
  const panelH = 55;

  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.strokeStyle = "#ded895";
  ctx.lineWidth = 3;

  roundRect(panelX, panelY, panelW, panelH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#d38b34";
  ctx.font = "bold 15px Arial";
  ctx.textAlign = "center";
  ctx.fillText("BEST HIGH SCORE", WIDTH / 2, panelY + 22);

  drawSmallScore(bestScore, WIDTH / 2 - String(bestScore).length * 8, panelY + 30);

  ctx.restore();
}

function drawGameOverScreen() {
  drawScore(score, WIDTH / 2, 70);

  const gameOverWidth = 192;
  const gameOverHeight = 42;

  ctx.drawImage(
    assets.ui.gameOver,
    WIDTH / 2 - gameOverWidth / 2,
    140,
    gameOverWidth,
    gameOverHeight
  );

  drawResultPanel();
}

function drawResultPanel() {
  ctx.save();

  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.strokeStyle = "#ded895";
  ctx.lineWidth = 3;

  const panelX = 44;
  const panelY = 215;
  const panelW = 200;
  const panelH = 105;

  roundRect(panelX, panelY, panelW, panelH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#d38b34";
  ctx.font = "bold 16px Arial";
  ctx.fillText("SCORE", panelX + 22, panelY + 35);
  ctx.fillText("BEST", panelX + 22, panelY + 75);

  drawSmallScore(score, panelX + 145, panelY + 21);
  drawSmallScore(bestScore, panelX + 145, panelY + 61);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "center";
  ctx.fillText("Click / Space để chơi lại", WIDTH / 2, panelY + panelH + 42);

  ctx.restore();
}

function roundRect(x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawScore(value, centerX, y) {
  const digits = String(value).split("");
  const digitWidth = 24;
  const digitHeight = 36;
  const spacing = 2;
  const totalWidth = digits.length * digitWidth + (digits.length - 1) * spacing;

  let x = centerX - totalWidth / 2;

  digits.forEach(digit => {
    const img = assets.ui.numbers[Number(digit)];

    ctx.drawImage(img, x, y, digitWidth, digitHeight);

    x += digitWidth + spacing;
  });
}

function drawSmallScore(value, x, y) {
  const digits = String(value).split("");
  const digitWidth = 14;
  const digitHeight = 21;
  const spacing = 1;

  digits.forEach(digit => {
    const img = assets.ui.numbers[Number(digit)];

    ctx.drawImage(img, x, y, digitWidth, digitHeight);

    x += digitWidth + spacing;
  });
}

let lastTime = 0;
let frameCount = 0;
const maxFPS = 60; // Giới hạn FPS để tối ưu mobile
const frameDuration = 1000 / maxFPS;

function gameLoop(currentTime) {
  const deltaTime = currentTime - lastTime;

  // Giới hạn frame rate cho mobile
  if (deltaTime < frameDuration) {
    requestAnimationFrame(gameLoop);
    return;
  }

  lastTime = currentTime;
  frameCount++;

  update();
  draw();

  requestAnimationFrame(gameLoop);
}

// Khởi tạo game
setupNewGame();

// Ẩn loading indicator khi assets tải xong
const loadingIndicator = document.getElementById('loadingIndicator');
const checkAssetsLoaded = setInterval(() => {
  if (assetsLoaded) {
    if (loadingIndicator) {
      loadingIndicator.classList.add('hidden');
    }
    clearInterval(checkAssetsLoaded);
  }
}, 100);

requestAnimationFrame(gameLoop);

// Event listeners
canvas.addEventListener("click", jump);

document.addEventListener("keydown", event => {
  if (event.code === "Space") {
    event.preventDefault();
    jump();
  }
});

canvas.addEventListener("touchstart", event => {
  event.preventDefault();
  jump();
},
{ passive: false
});