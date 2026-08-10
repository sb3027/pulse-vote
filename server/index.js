const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

let activePoll = {
  question: "Which tech stack do you prefer?",
  options: [
    { id: '1', text: 'React + Node.js', votes: 0 },
    { id: '2', text: 'Next.js + Supabase', votes: 0 },
    { id: '3', text: 'Vue + Express', votes: 0 }
  ]
};

io.on('connection', (socket) => {
  socket.emit('poll_data', activePoll);

  socket.on('cast_vote', (optionId) => {
    const option = activePoll.options.find(o => o.id === optionId);
    if (option) {
      option.votes += 1;
      io.emit('poll_data', activePoll);
    }
  });

  socket.on('create_poll', (newPollData) => {
    activePoll = {
      question: newPollData.question,
      options: newPollData.options.map((opt, i) => ({ id: String(i + 1), text: opt, votes: 0 }))
    };
    io.emit('poll_data', activePoll);
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));