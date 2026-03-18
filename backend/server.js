
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const pool = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

pool.query(`
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  room TEXT,
  username TEXT,
  content TEXT
);
`);

let users = {};

app.get('/messages/:room', async (req, res) => {
  const r = await pool.query(
    'SELECT * FROM messages WHERE room=$1 ORDER BY id ASC',
    [req.params.room]
  );
  res.json(r.rows);
});

io.on('connection', (socket) => {
  socket.on('join', ({ username, room }) => {
    socket.join(room);
    users[socket.id] = { username, room };
    io.to(room).emit('users', Object.values(users).filter(u => u.room === room));
  });

  socket.on('message', async (msg) => {
    const user = users[socket.id];
    await pool.query(
      'INSERT INTO messages(room, username, content) VALUES($1,$2,$3)',
      [user.room, user.username, msg]
    );
    io.to(user.room).emit('message', {
      username: user.username,
      content: msg
    });
  });

  socket.on('disconnect', () => {
    const user = users[socket.id];
    delete users[socket.id];
    if (user) {
      io.to(user.room).emit('users', Object.values(users).filter(u => u.room === user.room));
    }
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log('Backend running on port ' + PORT);
});