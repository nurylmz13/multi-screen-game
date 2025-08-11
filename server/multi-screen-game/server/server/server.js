const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Oyun durumu
let gameState = {
  players: [],
  moderator: null,
  gameStarted: false
};

// Socket bağlantıları
io.on('connection', (socket) => {
  console.log('Yeni bağlantı:', socket.id);

  // Moderatör olarak bağlan
  socket.on('join-as-moderator', () => {
    gameState.moderator = socket.id;
    socket.join('moderators');
    console.log('Moderatör bağlandı:', socket.id);
  });

  // Oyuncu olarak bağlan
  socket.on('join-as-player', (playerName) => {
    const player = {
      id: socket.id,
      name: playerName
    };
    gameState.players.push(player);
    socket.join('players');
    
    // Tüm ekranlara güncellemeyi gönder
    io.emit('game-updated', gameState);
    console.log('Oyuncu bağlandı:', playerName);
  });

  // Bağlantı koptuğunda
  socket.on('disconnect', () => {
    // Oyuncuyu listeden çıkar
    gameState.players = gameState.players.filter(p => p.id !== socket.id);
    
    // Moderatör ayrıldıysa
    if (gameState.moderator === socket.id) {
      gameState.moderator = null;
    }
    
    io.emit('game-updated', gameState);
    console.log('Bağlantı koptu:', socket.id);
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server http://localhost:${PORT} adresinde çalışıyor`);
});