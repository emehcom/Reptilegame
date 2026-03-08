const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game variables
const gridSize = 20;
const tileCount = canvas.width / gridSize;

let snake = [{ x: 10, y: 10 }];
let food = { x: 15, y: 15 };
let dx = 1;
let dy = 0;
let nextDx = 1;
let nextDy = 0;
let score = 0;
let gameRunning = false;
let gamePaused = false;
let gameOver = false;
let gameSpeed = 100; // milliseconds per frame
let baseSpeed = 100;
let speedLevel = 5;

let currentMode = 'classic'; // classic, hard, speed

// Game modes
const modes = {
    classic: {
        name: 'Classic',
        description: 'Standard gameplay - wrap around at edges',
        wallsEnabled: false,
        speedMultiplier: 1,
    },
    hard: {
        name: 'Hard (Walls)',
        description: 'Hit walls = Game Over',
        wallsEnabled: true,
        speedMultiplier: 1,
    },
    speed: {
        name: 'Speed',
        description: 'Speed increases much faster!',
        wallsEnabled: true,
        speedMultiplier: 1.5,
    }
};

let gameLoop;

// Select game mode
function selectMode(mode) {
    if (gameRunning) return;
    
    currentMode = mode;
    document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`button[onclick="selectMode('${mode}')"]`).classList.add('active');
    
    const modeInfo = modes[mode];
    document.getElementById('modeDisplay').textContent = modeInfo.name;
    document.getElementById('difficultyInfo').textContent = modeInfo.description;
    
    gameOver = false;
    document.getElementById('gameStatus').textContent = '';
    document.getElementById('gameStatus').classList.remove('game-over');
}

// Start game
function startGame() {
    if (gameRunning) return;
    
    snake = [{ x: 10, y: 10 }];
    dx = 1;
    dy = 0;
    nextDx = 1;
    nextDy = 0;
    score = 0;
    speedLevel = 5;
    gameSpeed = baseSpeed;
    gameRunning = true;
    gamePaused = false;
    gameOver = false;
    
    document.getElementById('startBtn').style.display = 'none';
    document.getElementById('pauseBtn').style.display = 'inline-block';
    document.getElementById('gameStatus').textContent = '';
    document.querySelectorAll('.mode-btn').forEach(btn => btn.disabled = true);
    
    generateFood();
    update();
}

// Toggle pause
function togglePause() {
    if (!gameRunning) return;
    
    gamePaused = !gamePaused;
    const statusEl = document.getElementById('gameStatus');
    
    if (gamePaused) {
        statusEl.textContent = '⏸ PAUSED';
        statusEl.classList.add('paused');
        clearTimeout(gameLoop);
    } else {
        statusEl.textContent = '';
        statusEl.classList.remove('paused');
        update();
    }
}

// Generate random food
function generateFood() {
    food = {
        x: Math.floor(Math.random() * tileCount),
        y: Math.floor(Math.random() * tileCount)
    };
    
    // Make sure food doesn't spawn on snake
    for (let segment of snake) {
        if (segment.x === food.x && segment.y === food.y) {
            generateFood();
            return;
        }
    }
}

// Update game state
function update() {
    if (gamePaused) {
        gameLoop = setTimeout(update, gameSpeed);
        return;
    }
    
    // Update direction
    dx = nextDx;
    dy = nextDy;
    
    // Calculate new head position
    let head = { x: snake[0].x + dx, y: snake[0].y + dy };
    
    // Handle wrapping (classic mode) or wall collision (hard/speed mode)
    const modeInfo = modes[currentMode];
    if (modeInfo.wallsEnabled) {
        if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
            endGame();
            return;
        }
    } else {
        // Wrap around
        head.x = (head.x + tileCount) % tileCount;
        head.y = (head.y + tileCount) % tileCount;
    }
    
    // Check self collision
    for (let segment of snake) {
        if (head.x === segment.x && head.y === segment.y) {
            endGame();
            return;
        }
    }
    
    snake.unshift(head);
    
    // Check food collision
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        speedLevel = Math.min(15, 5 + Math.floor(score / 50));
        
        const modeInfo = modes[currentMode];
        gameSpeed = Math.max(30, baseSpeed - (speedLevel - 5) * 8 * modeInfo.speedMultiplier);
        
        updateUI();
        generateFood();
    } else {
        snake.pop();
    }
    
    draw();
    gameLoop = setTimeout(update, gameSpeed);
}

// End game
function endGame() {
    gameRunning = false;
    gameOver = true;
    clearTimeout(gameLoop);
    
    document.getElementById('pauseBtn').style.display = 'none';
    document.getElementById('startBtn').style.display = 'inline-block';
    document.getElementById('startBtn').textContent = 'PLAY AGAIN';
    document.querySelectorAll('.mode-btn').forEach(btn => btn.disabled = false);
    
    const statusEl = document.getElementById('gameStatus');
    statusEl.textContent = `GAME OVER! Final Score: ${score}`;
    statusEl.classList.add('game-over');
}

// Draw game
function draw() {
    // Clear canvas
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= tileCount; i++) {
        ctx.beginPath();
        ctx.moveTo(i * gridSize, 0);
        ctx.lineTo(i * gridSize, canvas.height);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i * gridSize);
        ctx.lineTo(canvas.width, i * gridSize);
        ctx.stroke();
    }
    
    // Draw snake with legs
    snake.forEach((segment, index) => {
        const x = segment.x * gridSize;
        const y = segment.y * gridSize;
        
        // Body color gradient
        if (index === 0) {
            // Head
            ctx.fillStyle = '#00ff00';
            ctx.shadowColor = '#00ff00';
            ctx.shadowBlur = 10;
        } else {
            // Body
            ctx.fillStyle = '#00cc00';
            ctx.shadowColor = 'transparent';
        }
        
        ctx.fillRect(x + 1, y + 1, gridSize - 2, gridSize - 2);
        
        // Draw eyes on head
        if (index === 0) {
            ctx.fillStyle = '#000';
            const eyeOffset = 5;
            const eyeSize = 2;
            
            if (dx === 1) { // Moving right
                ctx.fillRect(x + 10, y + 5, eyeSize, eyeSize);
                ctx.fillRect(x + 10, y + gridSize - 7, eyeSize, eyeSize);
            } else if (dx === -1) { // Moving left
                ctx.fillRect(x + 8, y + 5, eyeSize, eyeSize);
                ctx.fillRect(x + 8, y + gridSize - 7, eyeSize, eyeSize);
            } else if (dy === -1) { // Moving up
                ctx.fillRect(x + 5, y + 8, eyeSize, eyeSize);
                ctx.fillRect(x + gridSize - 7, y + 8, eyeSize, eyeSize);
            } else if (dy === 1) { // Moving down
                ctx.fillRect(x + 5, y + 10, eyeSize, eyeSize);
                ctx.fillRect(x + gridSize - 7, y + 10, eyeSize, eyeSize);
            }
        }
        
        // Draw legs on body segments
        if (index > 0 && index % 2 === 0) {
            ctx.fillStyle = '#00aa00';
            const legSize = 3;
            const legOffset = 2;
            
            // 4 legs per body segment
            ctx.fillRect(x + legOffset, y + legOffset, legSize, legSize); // top-left
            ctx.fillRect(x + gridSize - legOffset - legSize, y + legOffset, legSize, legSize); // top-right
            ctx.fillRect(x + legOffset, y + gridSize - legOffset - legSize, legSize, legSize); // bottom-left
            ctx.fillRect(x + gridSize - legOffset - legSize, y + gridSize - legOffset - legSize, legSize, legSize); // bottom-right
        }
    });
    
    ctx.shadowColor = 'transparent';
    
    // Draw food (golden apple-like)
    const fx = food.x * gridSize;
    const fy = food.y * gridSize;
    
    ctx.fillStyle = '#ffaa00';
    ctx.shadowColor = '#ffaa00';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(fx + gridSize / 2, fy + gridSize / 2, gridSize / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Food shine
    ctx.fillStyle = '#ffdd00';
    ctx.beginPath();
    ctx.arc(fx + 8, fy + 8, 3, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.shadowColor = 'transparent';
}

// Update UI
function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('speed').textContent = speedLevel;
}

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (!gameRunning) return;
    
    switch(e.key.toLowerCase()) {
        case 'arrowup':
        case 'w':
            if (dy === 0) {
                nextDx = 0;
                nextDy = -1;
            }
            e.preventDefault();
            break;
        case 'arrowdown':
        case 's':
            if (dy === 0) {
                nextDx = 0;
                nextDy = 1;
            }
            e.preventDefault();
            break;
        case 'arrowleft':
        case 'a':
            if (dx === 0) {
                nextDx = -1;
                nextDy = 0;
            }
            e.preventDefault();
            break;
        case 'arrowright':
        case 'd':
            if (dx === 0) {
                nextDx = 1;
                nextDy = 0;
            }
            e.preventDefault();
            break;
        case ' ':
            togglePause();
            e.preventDefault();
            break;
    }
});

// Initial draw
draw();
updateUI();
