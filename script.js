const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

canvas.width = 1600;
canvas.height = 900;

let score = 0;
let round = 1;
let lives = 3;
let bestScore = parseInt(localStorage.getItem("bestScore")) || 0;
let bestRound = parseInt(localStorage.getItem("bestRound")) || 0;
let gameRunning = false;

const shootSound = new Audio("sound/shoot.mp3");
const explosionSound = new Audio("sound/explosion.mp3");
const gameOverSound = new Audio("sound/gameover.mp3");
shootSound.volume = 0.5;
explosionSound.volume = 0.55;
gameOverSound.volume = 0.6;

class Particle {
    constructor(x, y, color, type = 'explosion') {
        this.x = x;
        this.y = y;
        this.color = color;
        this.type = type;
        this.size = type === 'falcon' ? Math.random() * 8 + 4 : Math.random() * 4 + 2;
        this.speedX = type === 'falcon' ? (Math.random() - 0.5) * 2 : Math.random() * 6 - 3;
        this.speedY = type === 'falcon' ? Math.random() * 5 + 3 : Math.random() * 6 - 3;
        this.alpha = 1;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.alpha -= (this.type === 'falcon' ? 0.05 : 0.02);
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

const particles = [];

let imagesLoaded = 0;
const totalImages = 5;

function onImageLoad() {
    imagesLoaded++;
    if (imagesLoaded === totalImages) {
        document.getElementById("startButton").disabled = false;
        document.getElementById("startButton").textContent = "СТАРТ";
    }
}

const playerSprite = new Image(); playerSprite.onload = onImageLoad; playerSprite.src = "img/sticker375x3601.png";
const enemySprite = new Image(); enemySprite.onload = onImageLoad; enemySprite.src = "img/17-170719_enemy-spaceship.png";
const bulletSprite = new Image(); bulletSprite.onload = onImageLoad; bulletSprite.src = "img/pngtree-red-bullet-effect-light-effect-png-image_4313886.png";
const gameBg = new Image(); gameBg.onload = onImageLoad; gameBg.src = "img/basalogika.jpg";
const gameBgDestroyed = new Image(); gameBgDestroyed.onload = onImageLoad; gameBgDestroyed.src = "img/destroyedbasalogika.png";

let currentBg = gameBg;

const loseLineY = canvas.height - 180;
const player = { width: 90, height: 90, x: 755, y: 780, speed: 12 };
const bullets = [];
const enemies = [];
let enemyDirection = 1;
let enemySpeed = 0.7;

function createEnemies() {
    enemies.length = 0;
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 9; col++) {
            enemies.push({ x: 150 + col * 120, y: 80 + row * 100, width: 80, height: 80, alive: true });
        }
    }
}

const keys = { left: false, right: false, space: false };
document.addEventListener("keydown", e => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "Space") {
        if (!keys.space && gameRunning) {
            bullets.push({ x: player.x + 38, y: player.y, width: 14, height: 28, speed: 15 });
            shootSound.currentTime = 0;
            shootSound.play().catch(() => {});
        }
        keys.space = true;
    }
});
document.addEventListener("keyup", e => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
    if (e.code === "Space") keys.space = false;
});

function setGameBackground(destroyed = false) {
    currentBg = destroyed ? gameBgDestroyed : gameBg;
}

function startGame() {
    document.getElementById("startScreen").style.display = "none";
    document.getElementById("gameOver").style.display = "none";
    setGameBackground(false);
    gameRunning = true;
    createEnemies();
    updateHUD();
}

function gameOver() {
    gameRunning = false;
    setGameBackground(true);
    if (round > bestRound) {
        bestRound = round;
        localStorage.setItem("bestRound", bestRound);
    }
    updateHUD();
    gameOverSound.currentTime = 0;
    gameOverSound.play().catch(() => {});
    document.getElementById("gameOver").style.display = "block";
    canvas.classList.add("shake");
    setTimeout(() => canvas.classList.remove("shake"), 300);
}

function restartGame() {
    score = 0; lives = 3; round = 1; enemySpeed = 0.7; enemyDirection = 1;
    bullets.length = 0; particles.length = 0;
    startGame();
}

function updateHUD() {
    document.getElementById("score").textContent = score;
    document.getElementById("lives").textContent = lives;
    document.getElementById("round").textContent = round;
    document.getElementById("bestScore").textContent = bestScore;
    document.getElementById("bestRound").textContent = bestRound;
}

function gameLoop() {
    ctx.drawImage(currentBg, 0, 0, canvas.width, canvas.height);
    
    // Лінія захисту
    ctx.strokeStyle = "red"; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(0, loseLineY); ctx.lineTo(canvas.width, loseLineY); ctx.stroke();

    if (gameRunning) {
        // Рух гравця
        if (keys.left && player.x > 0) player.x -= player.speed;
        if (keys.right && player.x + player.width < canvas.width) player.x += player.speed;

        // Ефект Сокола (двигун)
        for(let i=0; i<2; i++) particles.push(new Particle(player.x + 45, player.y + 85, "#00d4ff", 'falcon'));

        // Кулі
        for (let i = bullets.length - 1; i >= 0; i--) {
            bullets[i].y -= bullets[i].speed;
            ctx.drawImage(bulletSprite, bullets[i].x, bullets[i].y, bullets[i].width, bullets[i].height);
            if (bullets[i].y < -20) bullets.splice(i, 1);
        }

        // Вороги
        let hitEdge = false;
        enemies.forEach(e => {
            if (!e.alive) return;
            e.x += enemyDirection * enemySpeed;
            if (e.x + e.width > canvas.width || e.x < 0) hitEdge = true;
            ctx.drawImage(enemySprite, e.x, e.y, e.width, e.height);
            if (e.y + e.height >= loseLineY) { lives--; updateHUD(); if(lives<=0) gameOver(); else createEnemies(); }
        });

        if (hitEdge) { enemyDirection *= -1; enemies.forEach(e => e.y += 30); }

        // Колізії
        bullets.forEach((b, bi) => {
            enemies.forEach((e, ei) => {
                if (e.alive && b.x < e.x + e.width && b.x + b.width > e.x && b.y < e.y + e.height) {
                    e.alive = false; bullets.splice(bi, 1);
                    explosionSound.currentTime = 0;
                    explosionSound.play().catch(() => {});
                    for(let k=0; k<10; k++) particles.push(new Particle(e.x + 40, e.y + 40, "#ff7b39"));
                    score += 10;
                    if (score > bestScore) {
                        bestScore = score;
                        localStorage.setItem("bestScore", score);
                    }
                    updateHUD();
                }
            });
        });

        if (enemies.filter(e => e.alive).length === 0) { 
            round++; 
            if (round > bestRound) {
                bestRound = round;
                localStorage.setItem("bestRound", bestRound);
            }
            enemySpeed += 0.2; createEnemies(); 
            updateHUD();
            const ov = document.getElementById("roundOverlay");
            ov.textContent = "ROUND " + round; ov.style.opacity = "1";
            setTimeout(() => ov.style.opacity = "0", 1500);
        }
    }

    // Малюємо гравця та частинки
    ctx.drawImage(playerSprite, player.x, player.y, player.width, player.height);
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        particles[i].draw();
        if (particles[i].alpha <= 0) particles.splice(i, 1);
    }

    requestAnimationFrame(gameLoop);
}

updateHUD();
gameLoop();