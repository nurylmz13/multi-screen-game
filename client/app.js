// multi-screen-game/client/app.js

const socket = io();

// Kullanıcı rolünü saklamak
let role = null;
let currentQuestionIndex = 0;

// DOM elementleri
const questionImage = document.getElementById("question-image");
const questionText = document.getElementById("question-text");
const optionsContainer = document.getElementById("options-container");
const feedbackText = document.getElementById("feedback");
const startBtn = document.getElementById("start-btn");
const nextBtn = document.getElementById("next-btn");
const resultsBtn = document.getElementById("results-btn");
const resultsContainer = document.getElementById("results");

// Moderatör olarak bağlanma
if (document.body.classList.contains("moderator")) {
  const name = prompt("Moderatör adınız:");
  socket.emit("join-as-moderator", { name });
  role = "moderator";
}

// Oyuncu olarak bağlanma
if (document.body.classList.contains("player")) {
  const name = prompt("Adınız:");
  socket.emit("join-as-player", { name });
  role = "player";
}

// Moderatör: Quiz başlat
if (startBtn) {
  startBtn.addEventListener("click", () => {
    socket.emit("start-game");
    sendQuestion(0);
  });
}

// Moderatör: Sonraki soru
if (nextBtn) {
  nextBtn.addEventListener("click", () => {
    currentQuestionIndex++;
    if (currentQuestionIndex < mailQuizData.length) {
      sendQuestion(currentQuestionIndex);
    } else {
      alert("Quiz bitti!");
    }
  });
}

// Moderatör: Sonuçları göster
if (resultsBtn) {
  resultsBtn.addEventListener("click", () => {
    socket.emit("show-results");
  });
}

// Soru gönderme (Moderatör)
function sendQuestion(index) {
  const q = mailQuizData[index];
  socket.emit("send-question", {
    question: q.question,
    options: q.options,
    correctAnswer: q.correctAnswer,
    mailImage: q.mailImage
  });
}

// Oyuncu: Yeni soru alındığında
socket.on("new-question", (q) => {
  if (role === "player") {
    feedbackText.textContent = "";
    questionImage.src = q.mailImage || "";
    questionText.textContent = q.question;
    optionsContainer.innerHTML = "";
    q.options.forEach(option => {
      const btn = document.createElement("button");
      btn.textContent = option;
      btn.addEventListener("click", () => {
        socket.emit("submit-answer", { answer: option });
      });
      optionsContainer.appendChild(btn);
    });
  }
});

// Oyuncu: Cevap sonucu
socket.on("answer-result", ({ isCorrect, score }) => {
  feedbackText.textContent = isCorrect ? `Doğru! Skorunuz: ${score}` : `Yanlış! Skorunuz: ${score}`;
});

// Moderatör: Cevapları gör
socket.on("answer-received", (data) => {
  if (role === "moderator") {
    const p = document.createElement("p");
    p.textContent = `${data.player} cevapladı: ${data.answer} (${data.isCorrect ? "✓" : "✗"})`;
    resultsContainer.appendChild(p);
  }
});

// Sonuçlar gösterildiğinde
socket.on("show-results", ({ results, correctAnswer }) => {
  resultsContainer.innerHTML = `<h3>Doğru cevap: ${correctAnswer}</h3>`;
  results.forEach(r => {
    const p = document.createElement("p");
    p.textContent = `${r.name} - ${r.score} puan`;
    resultsContainer.appendChild(p);
  });
});
