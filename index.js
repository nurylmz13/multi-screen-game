import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

io.on("connection", (socket) => {
  console.log("Yeni bağlantı:", socket.id);

  socket.on("startQuiz", (quizData) => {
    io.emit("quizStarted", quizData);
  });

  socket.on("nextQuestion", (index) => {
    io.emit("showQuestion", index);
  });

  socket.on("answer", (data) => {
    io.emit("answerSubmitted", data);
  });

  socket.on("disconnect", () => {
    console.log("Bağlantı koptu:", socket.id);
  });
});

server.listen(3000, () => {
  console.log("Socket.IO server çalışıyor 3000 portunda");
});
