const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score');

// 游戏状态
let score = 0;
const GRID_SIZE = 20;

// 玩家坦克
const player = {
    x: 100,
    y: 500,
    width: 40,
    height: 60,
    speed: 5,
    color: '#00FF00',
    direction: 'up',
    bullets: [],
    shootCooldown: 0
};

// 敌人坦克
let enemies = [];

// 障碍物
const obstacles = [
    {x: 200, y: 200, width: 60, height: 60},
    {x: 400, y: 300, width: 60, height: 60},
    {x: 600, y: 150, width: 60, height: 60}
];

// 初始化敌人
function initEnemies() {
    enemies = [];
    for (let i = 0; i < 3; i++) {
        enemies.push({
            x: 50 + i * 250,
            y: 50,
            width: 40,
            height: 60,
            speed: 2,
            color: '#FF0000',
            direction: 'down',
            shootCooldown: 0
        });
    }
}

// 绘制坦克
function drawTank(tank) {
    ctx.fillStyle = tank.color;
    ctx.fillRect(tank.x, tank.y, tank.width, tank.height);

    // 坦克炮管
    ctx.fillStyle = '#333';
    switch(tank.direction) {
        case 'up':
            ctx.fillRect(tank.x + tank.width/2 - 5, tank.y - 10, 10, 20);
            break;
        case 'down':
            ctx.fillRect(tank.x + tank.width/2 - 5, tank.y + tank.height, 10, 20);
            break;
        case 'left':
            ctx.fillRect(tank.x - 10, tank.y + tank.height/2 - 5, 20, 10);
            break;
        case 'right':
            ctx.fillRect(tank.x + tank.width, tank.y + tank.height/2 - 5, 20, 10);
            break;
    }
}

// 绘制子弹
function drawBullets(bullets) {
    ctx.fillStyle = '#FFFF00';
    bullets.forEach(bullet => {
        ctx.fillRect(bullet.x, bullet.y, 6, 6);
    });
}

// 绘制障碍物
function drawObstacles() {
    ctx.fillStyle = '#8B4513';
    obstacles.forEach(obstacle => {
        ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    });
}

// 检测碰撞
function checkCollision(obj1, obj2) {
    return obj1.x < obj2.x + obj2.width &&
           obj1.x + obj1.width > obj2.x &&
           obj1.y < obj2.y + obj2.height &&
           obj1.y + obj1.height > obj2.y;
}

// 玩家移动
function movePlayer() {
    // 上下左右移动
    if (keys.up && player.y > 0) {
        player.y -= player.speed;
        player.direction = 'up';
    }
    if (keys.down && player.y < canvas.height - player.height) {
        player.y += player.speed;
        player.direction = 'down';
    }
    if (keys.left && player.x > 0) {
        player.x -= player.speed;
        player.direction = 'left';
    }
    if (keys.right && player.x < canvas.width - player.width) {
        player.x += player.speed;
        player.direction = 'right';
    }

    // 与障碍物碰撞检测
    obstacles.forEach(obstacle => {
        if (checkCollision(player, obstacle)) {
            // 碰撞后回退
            if (player.direction === 'up') player.y += player.speed;
            if (player.direction === 'down') player.y -= player.speed;
            if (player.direction === 'left') player.x += player.speed;
            if (player.direction === 'right') player.x -= player.speed;
        }
    });
}

// 敌人AI
function moveEnemies() {
    enemies.forEach((enemy, index) => {
        // 简单移动模式
        if (enemy.direction === 'down') {
            enemy.y += enemy.speed;
            if (enemy.y > canvas.height) {
                enemy.y = -enemy.height;
                enemy.x = Math.random() * (canvas.width - enemy.width);
            }
        }

        // 每隔一段时间射击
        if (enemy.shootCooldown <= 0) {
            shootBullet(enemy);
            enemy.shootCooldown = 100; // 射击冷却
        } else {
            enemy.shootCooldown--;
        }
    });
}

// 发射子弹
function shootBullet(tank) {
    const bullet = {
        x: tank.x + tank.width/2 - 3,
        y: tank.y + tank.height/2 - 3,
        speed: 7,
        direction: tank.direction,
        isPlayer: tank === player
    };

    if (tank.direction === 'up') bullet.y = tank.y - 5;
    if (tank.direction === 'down') bullet.y = tank.y + tank.height + 5;
    if (tank.direction === 'left') bullet.x = tank.x - 5;
    if (tank.direction === 'right') bullet.x = tank.x + tank.width + 5;

    if (tank === player) {
        player.bullets.push(bullet);
        player.shootCooldown = 20; // 玩家射击冷却
    } else {
        enemyBullets.push(bullet);
    }
}

// 移动子弹
function moveBullets() {
    // 玩家子弹
    player.bullets = player.bullets.filter(bullet => {
        if (bullet.direction === 'up') bullet.y -= bullet.speed;
        if (bullet.direction === 'down') bullet.y += bullet.speed;
        if (bullet.direction === 'left') bullet.x -= bullet.speed;
        if (bullet.direction === 'right') bullet.x += bullet.speed;

        // 检测边界
        if (bullet.x < 0 || bullet.x > canvas.width ||
            bullet.y < 0 || bullet.y > canvas.height) {
            return false;
        }

        // 检测与敌人的碰撞
        for (let i = 0; i < enemies.length; i++) {
            if (checkCollision(bullet, {
                x: enemies[i].x,
                y: enemies[i].y,
                width: enemies[i].width,
                height: enemies[i].height
            })) {
                score += 100;
                scoreDisplay.textContent = `得分: ${score}`;
                enemies.splice(i, 1);
                if (enemies.length === 0) {
                    initEnemies(); // 新增一波敌人
                }
                return false;
            }
        }

        // 检测与障碍物的碰撞
        for (const obstacle of obstacles) {
            if (checkCollision(bullet, obstacle)) {
                return false;
            }
        }

        return true;
    });

    // 敌人子弹
    enemyBullets = enemyBullets.filter(bullet => {
        if (bullet.direction === 'up') bullet.y -= bullet.speed;
        if (bullet.direction === 'down') bullet.y += bullet.speed;
        if (bullet.direction === 'left') bullet.x -= bullet.speed;
        if (bullet.direction === 'right') bullet.x += bullet.speed;

        // 检测边界
        if (bullet.x < 0 || bullet.x > canvas.width ||
            bullet.y < 0 || bullet.y > canvas.height) {
            return false;
        }

        // 检测与玩家的碰撞
        if (checkCollision(bullet, {
            x: player.x,
            y: player.y,
            width: player.width,
            height: player.height
        })) {
            // 玩家死亡，重置游戏
            score = 0;
            scoreDisplay.textContent = `得分: ${score}`;
            initEnemies();
            player.x = 100;
            player.y = 500;
            return false;
        }

        // 检测与障碍物的碰撞
        for (const obstacle of obstacles) {
            if (checkCollision(bullet, obstacle)) {
                return false;
            }
        }

        return true;
    });
}

// 键盘事件
const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
    space: false
};

document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') keys.up = true;
    if (e.key === 'ArrowDown') keys.down = true;
    if (e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'ArrowRight') keys.right = true;
    if (e.key === ' ' && player.shootCooldown <= 0) {
        shootBullet(player);
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowUp') keys.up = false;
    if (e.key === 'ArrowDown') keys.down = false;
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowRight') keys.right = false;
});

// 游戏循环
let enemyBullets = [];
initEnemies();

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    movePlayer();
    moveEnemies();
    moveBullets();

    if (player.shootCooldown > 0) player.shootCooldown--;

    // 绘制所有元素
    drawObstacles();
    drawTank(player);
    enemies.forEach(drawTank);
    drawBullets(player.bullets);
    drawBullets(enemyBullets);

    requestAnimationFrame(gameLoop);
}

gameLoop();