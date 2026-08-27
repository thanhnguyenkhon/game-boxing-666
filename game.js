const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const authScreen = document.getElementById("auth-screen");
const btnAttack = document.getElementById("btn-attack");

// Set kích thước Canvas chuẩn màn hình
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Đối tượng Nhân vật
const player = {
    x: 100,
    y: 100,
    width: 40,
    height: 40,
    color: "#3498db",
    speed: 5,
    isAttacking: false
};

// 1. TỰ ĐỘNG LƯU & BỎ QUA ĐĂNG NHẬP
window.addEventListener("load", () => {
    const savedUser = localStorage.getItem("game_username");
    if (savedUser) {
        startGame(savedUser);
    }
});

function handleAuth() {
    const username = document.getElementById("username").value.trim();
    if (username) {
        localStorage.setItem("game_username", username); // Lưu vào bộ nhớ
        startGame(username);
    } else {
        alert("Vui lòng nhập tên tài khoản!");
    }
}

function startGame(username) {
    // Ẩn hoàn toàn khung đăng ký để KHÔNG bị đè/cản lượt bấm
    authScreen.classList.add("hidden");
    btnAttack.style.display = "block";
    
    // Gắn sự kiện bấm chiến đấu (Hỗ trợ cả cảm ứng Mobile và Chuột)
    btnAttack.addEventListener("pointerdown", doAttack);
    
    gameLoop();
}

// 2. XỬ LÝ NÚT CHIẾN ĐẤU
function doAttack(e) {
    e.preventDefault(); // Tránh lỗi cuộn màn hình trên Android
    player.isAttacking = true;
    
    setTimeout(() => {
        player.isAttacking = false;
    }, 300);
}

// 3. VÒNG LẶP GAME & GIỚI HẠN NHÂN VẬT TRONG MÀN HÌNH
function update() {
    // Giữ nhân vật luôn ở trong mép màn hình (Không ra ngoài)
    player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
    player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Vẽ nhân vật
    ctx.fillStyle = player.isAttacking ? "#f1c40f" : player.color;
    ctx.fillRect(player.x, player.y, player.width, player.height);

    // Hiệu ứng khi bấm CHIẾN ĐẤU
    if (player.isAttacking) {
        ctx.fillStyle = "red";
        ctx.beginPath();
        ctx.arc(player.x + player.width + 20, player.y + player.height / 2, 15, 0, Math.PI * 2);
        ctx.fill();
    }
}

function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}