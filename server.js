const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
app.use(express.static("public"));

const rooms = new Map();
const questions = [
  { q: "Planet terbesar di tata surya adalah…", a: ["Mars", "Jupiter", "Venus", "Saturnus"], correct: 1 },
  { q: "Berapa sisi yang dimiliki segi delapan?", a: ["6", "7", "8", "9"], correct: 2 },
  { q: "Bahasa yang berjalan langsung di browser adalah…", a: ["JavaScript", "Python", "C", "Rust"], correct: 0 },
  { q: "Samudra terluas di dunia adalah…", a: ["Atlantik", "Hindia", "Arktik", "Pasifik"], correct: 3 }
];

function code() { return crypto.randomBytes(3).toString("hex").toUpperCase(); }
function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, score: p.score, ready: p.ready })),
    game: room.game ? { type: room.game.type, questionIndex: room.game.questionIndex, question: room.game.questionIndex >= 0 ? questions[room.game.questionIndex]?.q : null, options: room.game.questionIndex >= 0 ? questions[room.game.questionIndex]?.a : [], answered: room.game.answered.size, total: room.players.size } : null
  };
}
function emitRoom(room) { io.to(room.code).emit("room:update", publicRoom(room)); }

io.on("connection", socket => {
  socket.on("room:create", ({ name }, cb) => {
    const roomCode = code();
    const room = { code: roomCode, hostId: socket.id, players: new Map(), game: null };
    room.players.set(socket.id, { id: socket.id, name: String(name || "Player").slice(0, 18), score: 0, ready: true });
    rooms.set(roomCode, room);
    socket.join(roomCode);
    cb?.({ ok: true, code: roomCode });
    emitRoom(room);
  });

  socket.on("room:join", ({ code: roomCode, name }, cb) => {
    const room = rooms.get(String(roomCode || "").toUpperCase());
    if (!room) return cb?.({ ok: false, error: "Room tidak ditemukan." });
    if (room.players.size >= 8) return cb?.({ ok: false, error: "Room sudah penuh (maksimal 8 pemain)." });
    room.players.set(socket.id, { id: socket.id, name: String(name || "Player").slice(0, 18), score: 0, ready: true });
    socket.join(room.code);
    cb?.({ ok: true, code: room.code });
    emitRoom(room);
    io.to(room.code).emit("chat:message", { system: true, text: `${name || "Player"} bergabung.` });
  });

  socket.on("game:start", () => {
    const room = [...rooms.values()].find(r => r.players.has(socket.id));
    if (!room || room.hostId !== socket.id) return;
    room.game = { type: "quiz", questionIndex: 0, answered: new Set(), locked: false };
    emitRoom(room);
    io.to(room.code).emit("game:started");
  });

  socket.on("game:answer", ({ index }) => {
    const room = [...rooms.values()].find(r => r.players.has(socket.id));
    if (!room?.game || room.game.locked || room.game.answered.has(socket.id)) return;
    const q = questions[room.game.questionIndex];
    if (!q) return;
    const player = room.players.get(socket.id);
    if (Number(index) === q.correct) player.score += 10;
    room.game.answered.add(socket.id);
    emitRoom(room);
    if (room.game.answered.size >= room.players.size) {
      room.game.locked = true;
      io.to(room.code).emit("game:reveal", { correct: q.correct, answer: q.a[q.correct] });
      setTimeout(() => {
        if (!rooms.has(room.code) || !room.game) return;
        room.game.questionIndex++;
        room.game.answered = new Set();
        room.game.locked = false;
        if (room.game.questionIndex >= questions.length) {
          io.to(room.code).emit("game:finished", { scores: [...room.players.values()].map(p => ({ name: p.name, score: p.score })).sort((a,b) => b.score-a.score) });
          room.game = null;
        }
        emitRoom(room);
      }, 2200);
    }
  });

  socket.on("chat:send", ({ text }) => {
    const room = [...rooms.values()].find(r => r.players.has(socket.id));
    if (!room) return;
    const player = room.players.get(socket.id);
    const message = String(text || "").trim().slice(0, 300);
    if (message) io.to(room.code).emit("chat:message", { name: player.name, text: message });
  });

  // WebRTC signaling relay. Media stays peer-to-peer; this server only relays setup messages.
  for (const event of ["rtc:offer", "rtc:answer", "rtc:ice"]) {
    socket.on(event, payload => {
      const room = [...rooms.values()].find(r => r.players.has(socket.id));
      if (room) socket.to(room.code).emit(event, { ...payload, from: socket.id });
    });
  }

  socket.on("disconnect", () => {
    for (const [key, room] of rooms) {
      if (!room.players.has(socket.id)) continue;
      room.players.delete(socket.id);
      if (room.hostId === socket.id) room.hostId = room.players.keys().next().value;
      if (!room.players.size) rooms.delete(key);
      else {
        io.to(key).emit("chat:message", { system: true, text: "Seorang pemain keluar." });
        emitRoom(room);
      }
    }
  });
});

server.listen(PORT, () => console.log(`MabarVerse running at http://localhost:${PORT}`));
