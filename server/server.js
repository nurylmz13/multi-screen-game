const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());

// Static dosyaları servis et
app.use(express.static(path.join(__dirname, '../client')));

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
  gameStarted: false,
  currentQuestion: null,
  scores: {}
};

// Socket bağlantıları
io.on('connection', (socket) => {
  console.log('Yeni bağlantı:', socket.id);

  // Moderatör olarak bağlan
  socket.on('join-as-moderator', (data) => {
    gameState.moderator = {
      id: socket.id,
      name: data.name || 'Moderatör'
    };
    socket.join('moderators');
    socket.emit('role-confirmed', { role: 'moderator', gameState });
    console.log('Moderatör bağlandı:', socket.id);
    
    // Tüm ekranlara güncelleme gönder
    io.emit('game-updated', gameState);
  });

  // Oyuncu olarak bağlan
  socket.on('join-as-player', (data) => {
    const player = {
      id: socket.id,
      name: data.name
    };
    gameState.players.push(player);
    gameState.scores[socket.id] = 0;
    socket.join('players');
    
    socket.emit('role-confirmed', { role: 'player', gameState });
    console.log('Oyuncu bağlandı:', data.name);
    
    // Tüm ekranlara güncellemeyi gönder
    io.emit('game-updated', gameState);
  });

  // Oyunu başlat (sadece moderatör)
  socket.on('start-game', () => {
    if (gameState.moderator && gameState.moderator.id === socket.id) {
      gameState.gameStarted = true;
      io.emit('game-started', gameState);
      console.log('Oyun başlatıldı');
    }
  });

  // Soru gönder (sadece moderatör)
  socket.on('send-question', (questionData) => {
    if (gameState.moderator && gameState.moderator.id === socket.id) {
      gameState.currentQuestion = {
        question: questionData.question,
        options: questionData.options,
        correctAnswer: questionData.correctAnswer,
        timestamp: Date.now()
      };
      
      // Oyunculara soruyu gönder (doğru cevabı gizle)
      const questionForPlayers = {
        question: questionData.question,
        options: questionData.options,
        timestamp: Date.now()
      };
      
      io.to('players').emit('new-question', questionForPlayers);
      io.to('moderators').emit('question-sent', gameState.currentQuestion);
      console.log('Soru gönderildi:', questionData.question);
    }
  });

  // Cevap al (sadece oyuncular)
  socket.on('submit-answer', (answerData) => {
    if (gameState.currentQuestion && gameState.players.find(p => p.id === socket.id)) {
      const isCorrect = answerData.answer === gameState.currentQuestion.correctAnswer;
      
      if (isCorrect) {
        gameState.scores[socket.id] += 10;
      }
      
      const player = gameState.players.find(p => p.id === socket.id);
      
      // Moderatöre cevabı bildir
      io.to('moderators').emit('answer-received', {
        player: player.name,
        answer: answerData.answer,
        isCorrect: isCorrect,
        playerId: socket.id
      });
      
      // Oyuncuya geri bildirim
      socket.emit('answer-result', { isCorrect, score: gameState.scores[socket.id] });
      
      console.log(`${player.name} cevap verdi:`, answerData.answer, isCorrect ? '✓' : '✗');
    }
  });

  // Sonuçları göster (sadece moderatör)
  socket.on('show-results', () => {
    if (gameState.moderator && gameState.moderator.id === socket.id) {
      const results = gameState.players.map(player => ({
        name: player.name,
        score: gameState.scores[player.id] || 0
      })).sort((a, b) => b.score - a.score);
      
      io.emit('show-results', { results, correctAnswer: gameState.currentQuestion?.correctAnswer });
      console.log('Sonuçlar gösterildi');
    }
  });

  // Oyunu sıfırla (sadece moderatör)
  socket.on('reset-game', () => {
    if (gameState.moderator && gameState.moderator.id === socket.id) {
      gameState.gameStarted = false;
      gameState.currentQuestion = null;
      gameState.players.forEach(player => {
        gameState.scores[player.id] = 0;
      });
      
      io.emit('game-reset', gameState);
      console.log('Oyun sıfırlandı');
    }
  });

  // Bağlantı koptuğunda
  socket.on('disconnect', () => {
    // Oyuncuyu listeden çıkar
    const playerIndex = gameState.players.findIndex(p => p.id === socket.id);
    if (playerIndex !== -1) {
      const playerName = gameState.players[playerIndex].name;
      gameState.players.splice(playerIndex, 1);
      delete gameState.scores[socket.id];
      console.log('Oyuncu ayrıldı:', playerName);
    }
    
    // Moderatör ayrıldıysa
    if (gameState.moderator && gameState.moderator.id === socket.id) {
      gameState.moderator = null;
      gameState.gameStarted = false;
      console.log('Moderatör ayrıldı');
    }
    
    io.emit('game-updated', gameState);
    console.log('Bağlantı koptu:', socket.id);
  });
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`🚀 Server http://localhost:${PORT} adresinde çalışıyor`);
  console.log(`📱 Moderatör: http://localhost:${PORT}/moderator.html`);
  console.log(`👥 Oyuncu: http://localhost:${PORT}/player.html`);
});