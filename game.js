const canvas = document.getElementById('pong');
const ctx = canvas.getContext('2d');
const levelInfo = document.getElementById('level-info');
const gameOverDiv = document.getElementById('game-over');
const restartBtn = document.getElementById('restart-btn');

// Game settings
const PADDLE_WIDTH = 12, PADDLE_HEIGHT = 90;
const BALL_RADIUS = 10;
const PLAYER_X = 16;
const AI_X = canvas.width - PADDLE_WIDTH - 16;
const MAX_SCORE = 5;

let level = 1;
let baseBallSpeed = 4;
let baseAiSpeed = 2.2;

// Game state
let playerY, aiY, aiSpeed, playerScore, aiScore, ball, ballSpeed;

// Initialize game
function initGame() {
    playerY = canvas.height / 2 - PADDLE_HEIGHT / 2;
    aiY = canvas.height / 2 - PADDLE_HEIGHT / 2;
    playerScore = 0;
    aiScore = 0;
    level = 1;
    ballSpeed = baseBallSpeed;
    aiSpeed = baseAiSpeed;
    resetBall();
    updateLevelInfo();
    gameOverDiv.style.display = 'none';
    restartBtn.style.display = 'none';
    gameActive = true;
}

function updateLevelInfo() {
    levelInfo.textContent = `Level: ${level}`;
}

function drawPaddle(x, y, color1, color2) {
    // Fancy vertical gradient paddle
    let grad = ctx.createLinearGradient(x, y, x, y + PADDLE_HEIGHT);
    grad.addColorStop(0, color1);
    grad.addColorStop(1, color2);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, PADDLE_WIDTH, PADDLE_HEIGHT);
}

function drawBall() {
    let grad = ctx.createRadialGradient(ball.x, ball.y, 2, ball.x, ball.y, BALL_RADIUS);
    grad.addColorStop(0, "#fffbe7");
    grad.addColorStop(0.5, "#fdc830");
    grad.addColorStop(1, "#f37335");
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_RADIUS, 0, 2 * Math.PI);
    ctx.fillStyle = grad;
    ctx.shadowColor = "#fdc830";
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowBlur = 0;
}

function draw() {
    // Background
    let background = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    background.addColorStop(0, "#485563");
    background.addColorStop(1, "#1a2980");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Center dashed line
    ctx.save();
    ctx.strokeStyle = "#fdc830";
    ctx.setLineDash([16, 12]);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(canvas.width/2, 0);
    ctx.lineTo(canvas.width/2, canvas.height);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Draw paddles
    drawPaddle(PLAYER_X, playerY, "#fdc830", "#f37335");
    drawPaddle(AI_X, aiY, "#43cea2", "#185a9d");

    // Draw ball
    drawBall();

    // Draw scores
    ctx.font = 'bold 36px Segoe UI, Arial';
    ctx.fillStyle = '#fffbe7';
    ctx.textAlign = "center";
    ctx.fillText(playerScore, canvas.width/4, 52);
    ctx.fillText(aiScore, canvas.width*3/4, 52);
}

let gameActive = true;

// Mouse movement controls left paddle
canvas.addEventListener('mousemove', (e) => {
    if (!gameActive) return;
    const rect = canvas.getBoundingClientRect();
    let mouseY = e.clientY - rect.top;
    playerY = mouseY - PADDLE_HEIGHT / 2;
    if (playerY < 0) playerY = 0;
    if (playerY + PADDLE_HEIGHT > canvas.height) playerY = canvas.height - PADDLE_HEIGHT;
});

restartBtn.onclick = () => {
    initGame();
    requestAnimationFrame(gameLoop);
};

function update() {
    if (!gameActive) return;

    // Ball movement
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Wall collision
    if (ball.y - BALL_RADIUS < 0) {
        ball.y = BALL_RADIUS;
        ball.vy = -ball.vy;
    }
    if (ball.y + BALL_RADIUS > canvas.height) {
        ball.y = canvas.height - BALL_RADIUS;
        ball.vy = -ball.vy;
    }

    // Player paddle collision
    if (
        ball.x - BALL_RADIUS < PLAYER_X + PADDLE_WIDTH &&
        ball.y > playerY &&
        ball.y < playerY + PADDLE_HEIGHT
    ) {
        ball.x = PLAYER_X + PADDLE_WIDTH + BALL_RADIUS;
        ball.vx = Math.abs(ball.vx) + 0.15 * level;
        ball.vx = Math.min(ball.vx, 13); // limit max speed
        ball.vx = Math.abs(ball.vx);
        ball.vx = ball.vx * (1 + 0.01 * level); // increase speed slightly on hit

        // "English"
        let collidePoint = ball.y - (playerY + PADDLE_HEIGHT / 2);
        ball.vy = collidePoint * 0.25;
    }

    // AI paddle collision
    if (
        ball.x + BALL_RADIUS > AI_X &&
        ball.y > aiY &&
        ball.y < aiY + PADDLE_HEIGHT
    ) {
        ball.x = AI_X - BALL_RADIUS;
        ball.vx = -Math.abs(ball.vx) - 0.15 * level;
        ball.vx = Math.max(ball.vx, -13);
        ball.vx = ball.vx * (1 + 0.01 * level);

        let collidePoint = ball.y - (aiY + PADDLE_HEIGHT / 2);
        ball.vy = collidePoint * 0.25;
    }

    // Score update
    if (ball.x - BALL_RADIUS < 0) {
        aiScore++;
        nextRound();
    }
    if (ball.x + BALL_RADIUS > canvas.width) {
        playerScore++;
        nextRound();
    }

    // AI movement
    let aiCenter = aiY + PADDLE_HEIGHT / 2;
    let diff = ball.y - aiCenter;
    if (Math.abs(diff) > 14) {
        aiY += aiSpeed * Math.sign(diff);
    }
    // Clamp AI paddle
    if (aiY < 0) aiY = 0;
    if (aiY + PADDLE_HEIGHT > canvas.height) aiY = canvas.height - PADDLE_HEIGHT;
}

function resetBall() {
    ball = {
        x: canvas.width / 2,
        y: canvas.height / 2,
        vx: (Math.random() > 0.5 ? 1 : -1) * (ballSpeed + Math.random()),
        vy: (Math.random() - 0.5) * (ballSpeed)
    };
}

function nextRound() {
    if (playerScore >= MAX_SCORE || aiScore >= MAX_SCORE) {
        endGame();
        return;
    }
    // Level up every 2 points
    let newLevel = 1 + Math.floor(Math.max(playerScore, aiScore) / 2);
    if (newLevel > level) {
        level = newLevel;
        ballSpeed = baseBallSpeed + level * 1.1;
        aiSpeed = baseAiSpeed + level * 0.6;
        updateLevelInfo();
    }
    resetBall();
}

function endGame() {
    gameActive = false;
    gameOverDiv.style.display = 'block';
    restartBtn.style.display = 'inline-block';
    if (playerScore > aiScore) {
        gameOverDiv.textContent = `You Win! 🏆 Final Score: ${playerScore} - ${aiScore}`;
    } else {
        gameOverDiv.textContent = `Game Over! AI Wins 😢 Final Score: ${playerScore} - ${aiScore}`;
    }
}

function gameLoop() {
    update();
    draw();
    if (gameActive) requestAnimationFrame(gameLoop);
}

// Start the game
initGame();
gameLoop();
