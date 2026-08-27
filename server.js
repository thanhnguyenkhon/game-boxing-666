const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

let users = {}; // DB tạm lưu User: { email, pass, name, id, stars, friends: [] }
let nextUserId = 1001;

function getRankTitle(stars) {
  if (stars <= 49) return "Huyền thoại";
  if (stars <= 299) return "Cao thủ";
  return "Thách đấu";
}

app.get('/', (req, res) => res.send('Boxing 3D Server Active!'));

io.on('connection', (socket) => {
  let currentUser = null;

  // Đăng ký / Đăng nhập
  socket.on('auth', ({ type, email, password, name }, callback) => {
    if (type === 'register') {
      if (users[email]) return callback({ success: false, msg: 'Gmail này đã đăng ký!' });
      currentUser = { email, password, name, id: nextUserId++, stars: 0, friends: [] };
      users[email] = currentUser;
      callback({ success: true, user: currentUser });
    } else {
      if (!users[email] || users[email].password !== password) {
        return callback({ success: false, msg: 'Sai Gmail hoặc mật khẩu!' });
      }
      currentUser = users[email];
      callback({ success: true, user: currentUser });
    }
  });

  // Tìm ID & Kết bạn
  socket.on('searchUser', (targetId, callback) => {
    const found = Object.values(users).find(u => u.id === parseInt(targetId));
    if (found) callback({ success: true, user: { id: found.id, name: found.name, stars: found.stars } });
    else callback({ success: false, msg: 'Không tìm thấy ID!' });
  });

  socket.on('addFriend', (friendId, callback) => {
    if (!currentUser) return;
    if (!currentUser.friends.includes(friendId)) currentUser.friends.push(friendId);
    callback({ success: true });
  });

  // Bảng xếp hạng
  socket.on('getLeaderboard', (callback) => {
    const list = Object.values(users)
      .map(u => ({ name: u.name, stars: u.stars, rank: getRankTitle(u.stars) }))
      .sort((a, b) => b.stars - a.stars);
    callback(list);
  });

  // Tìm trận Online 1v1 / 2v2 (Đợi 10s)
  let matchmakingQueue = [];
  socket.on('findMatch', ({ mode }) => {
    matchmakingQueue.push(socket);
    
    // Tạo timeout 10 giây nếu không có người
    const timer = setTimeout(() => {
      const idx = matchmakingQueue.indexOf(socket);
      if (idx !== -1) {
        matchmakingQueue.splice(idx, 1);
        socket.emit('matchTimeout', 'Không có ai online!');
      }
    }, 10000);

    if (mode === '1v1' && matchmakingQueue.length >= 2) {
      const p1 = matchmakingQueue.shift();
      const p2 = matchmakingQueue.shift();
      clearTimeout(timer);
      
      const roomId = `room_${Date.now()}`;
      p1.join(roomId); p2.join(roomId);
      io.to(roomId).emit('startOnlineMatch', { roomId, players: [p1.id, p2.id] });
    }
  });

  // Đồng bộ đòn đánh/HP
  socket.on('gameAction', (data) => {
    socket.to(data.roomId).emit('peerAction', data);
  });

  // Cập nhật Sao Thắng/Thua
  socket.on('matchResult', ({ result }) => {
    if (!currentUser) return;
    if (result === 'win') currentUser.stars += 1;
    else if (result === 'lose' && currentUser.stars > 0) currentUser.stars -= 1;
    socket.emit('updateUserData', currentUser);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));