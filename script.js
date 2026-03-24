// === 1. KONFIGURASI UTAMA ===
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const menuUI = document.getElementById('menu-ui');
const gameUI = document.getElementById('game-ui');

// Set saiz penuh skrin
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const MAP_WIDTH = 5000; 
const MAP_HEIGHT = 4000;
const TILE_SIZE = 100;

// State Game & Pengurusan Memori (Anti-Freeze)
let isGameRunning = false;
let gameRequestId; 
let hasKey = false;
let nearExit = false;
let keysPressed = {};
let score = parseInt(localStorage.getItem('granny2_score')) || 0;

// Entiti Game
let player, granny, keyItem, exitDoor;
let camera = { x: 0, y: 0 };

// === 2. SISTEM MENU & POINT ===
window.showCheckpoint = function() {
    alert("Point Tersimpan: " + score);
};

window.startGame = function() {
    // Reset semua butang supaya tak "jalan sendiri"
    keysPressed = {}; 
    isGameRunning = true;
    hasKey = false;
    nearExit = false;
    
    // Paparan UI
    menuUI.style.display = 'none';
    gameUI.style.display = 'block';
    document.getElementById('score-val').innerText = score;
    document.getElementById('status-text').innerText = "CARI KUNCI";
    document.getElementById('status-text').style.color = "red";
    
    // Mulakan Level
    initLevel();
    
    // Hentikan loop lama jika ada (Sangat penting untuk laptop)
    cancelAnimationFrame(gameRequestId); 
    gameLoop();
};

// Fungsi Tamat Game (Kalah atau Menang)
function backToMenu(isWin) {
    isGameRunning = false;
    cancelAnimationFrame(gameRequestId); // Matikan proses game terus
    keysPressed = {}; // Padam memori butang yang ditekan

    gameUI.style.display = 'none';
    menuUI.style.display = 'flex';

    if (isWin) {
        score++;
        localStorage.setItem('granny2_score', score);
        alert("TAHNIAH! ANDA BERJAYA KELUAR.");
    } else {
        alert("GRANNY TANGKAP ANDA! Cuba lagi.");
    }
    
    // Update score di menu
    document.getElementById('score-val').innerText = score;
}

// === 3. PENYEDIAAN ENTITI ===
function initLevel() {
    // Player di tengah
    player = { 
        x: MAP_WIDTH / 2, 
        y: MAP_HEIGHT / 2, 
        size: 20, 
        color: '#0f0', 
        speed: 6 
    };

    // Granny (Merah Gelap)
    granny = { 
        x: 300, 
        y: 300, 
        size: 25, 
        color: '#800', 
        speed: 5.4 
    };

    // Kunci (Kuning)
    keyItem = { 
        x: Math.random() * (MAP_WIDTH - 600) + 300, 
        y: Math.random() * (MAP_HEIGHT - 600) + 300, 
        size: 15, 
        visible: true 
    };

    // Pintu (Coklat)
    exitDoor = { 
        x: Math.random() * (MAP_WIDTH - 600) + 300, 
        y: Math.random() * (MAP_HEIGHT - 600) + 300, 
        w: 80, 
        h: 100 
    };
}

// === 4. SISTEM KAWALAN (PC/LAPTOP) ===
window.addEventListener('keydown', (e) => { 
    keysPressed[e.key.toLowerCase()] = true; 
});
window.addEventListener('keyup', (e) => { 
    keysPressed[e.key.toLowerCase()] = false; 
});

// Tekan E untuk Keluar
window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'e' && nearExit && hasKey) {
        backToMenu(true);
    }
});

// === 5. LOGIK PERGERAKAN (UPDATE) ===
function update() {
    if (!isGameRunning) return;

    // Gerak Player
    if (keysPressed['w']) player.y -= player.speed;
    if (keysPressed['s']) player.y += player.speed;
    if (keysPressed['a']) player.x -= player.speed;
    if (keysPressed['d']) player.x += player.speed;

    // Had Map
    player.x = Math.max(player.size, Math.min(MAP_WIDTH - player.size, player.x));
    player.y = Math.max(player.size, Math.min(MAP_HEIGHT - player.size, player.y));

    // Kamera Ikut Player
    camera.x = player.x - canvas.width / 2;
    camera.y = player.y - canvas.height / 2;
    camera.x = Math.max(0, Math.min(MAP_WIDTH - canvas.width, camera.x));
    camera.y = Math.max(0, Math.min(MAP_HEIGHT - canvas.height, camera.y));

    // AI Granny (Kejar Player)
    let dx = player.x - granny.x;
    let dy = player.y - granny.y;
    let dist = Math.sqrt(dx*dx + dy*dy);
    if (dist > 0) {
        granny.x += (dx/dist) * granny.speed;
        granny.y += (dy/dist) * granny.speed;
    }

    // Cek Pelanggaran Granny
    if (dist < player.size + granny.size) {
        backToMenu(false);
    }

    // Ambil Kunci
    if (keyItem.visible) {
        let dKey = Math.sqrt(Math.pow(player.x - keyItem.x, 2) + Math.pow(player.y - keyItem.y, 2));
        if (dKey < player.size + keyItem.size) {
            hasKey = true; 
            keyItem.visible = false;
            document.getElementById('status-text').innerText = "CARI PINTU COKLAT!";
            document.getElementById('status-text').style.color = "lime";
        }
    }

    // Dekat Pintu
    let dExit = Math.sqrt(Math.pow(player.x - (exitDoor.x + exitDoor.w/2), 2) + Math.pow(player.y - (exitDoor.y + exitDoor.h/2), 2));
    nearExit = (hasKey && dExit < 120);
    document.getElementById('interact-msg').style.display = nearExit ? 'block' : 'none';
}

// === 6. SISTEM LUKIS (DRAW) ===
function draw() {
    if (!isGameRunning) return;

    // PADAM JEJAK LAMA (Anti-Ghosting)
    ctx.clearRect(0, 0, canvas.width, canvas.height); 
    
    // Background Hitam Terang
    ctx.fillStyle = '#555D50';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // Lukis Grid Lantai
    ctx.strokeStyle = '#1a1a1a';
    for(let i=0; i<MAP_WIDTH; i+=TILE_SIZE){ ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,MAP_HEIGHT); ctx.stroke(); }
    for(let j=0; j<MAP_HEIGHT; j+=TILE_SIZE){ ctx.beginPath(); ctx.moveTo(0,j); ctx.lineTo(MAP_WIDTH,j); ctx.stroke(); }

    // Lukis Pintu
    ctx.fillStyle = '#422'; 
    ctx.fillRect(exitDoor.x, exitDoor.y, exitDoor.w, exitDoor.h);
    if(hasKey) { ctx.strokeStyle = 'lime'; ctx.lineWidth = 3; ctx.strokeRect(exitDoor.x, exitDoor.y, exitDoor.w, exitDoor.h); }

    // Lukis Kunci
    if(keyItem.visible) {
        ctx.fillStyle = 'yellow'; 
        ctx.beginPath(); 
        ctx.arc(keyItem.x, keyItem.y, keyItem.size, 0, Math.PI*2); 
        ctx.fill();
    }

    // Lukis Player (Hijau)
    ctx.fillStyle = player.color;
    ctx.beginPath(); 
    ctx.arc(player.x, player.y, player.size, 0, Math.PI*2); 
    ctx.fill();

    // Lukis Granny (Merah)
    ctx.fillStyle = granny.color;
    ctx.beginPath(); 
    ctx.arc(granny.x, granny.y, granny.size, 0, Math.PI*2); 
    ctx.fill();

    // === NAMA GRANNY DI ATAS BADAN ===
    ctx.fillStyle = "white";
    ctx.font = "bold 16px Arial";
    ctx.textAlign = "center";
    ctx.fillText("GRANNY", granny.x, granny.y - (granny.size + 10));

    ctx.restore();
}

// === 7. LOOP UTAMA ===
function gameLoop() {
    if (!isGameRunning) return;
    update();
    draw();
    gameRequestId = requestAnimationFrame(gameLoop);
}

// Handle Window Resize
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});