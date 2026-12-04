const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

module.exports = (io) => {
  io.use(async (socket, next) => {
    try {
      const { id } = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      const user = await User.findById(id);
      if (!user || user.blocked) return next(new Error('unauthorized'));
      socket.user = user;
      next();
    } catch { next(new Error('unauthorized')); }
  });

  io.on('connection', (socket) => {
    socket.on('join', async (conversationId) => {
      const ok = await Conversation.exists({ _id: conversationId, participants: socket.user._id });
      if (ok) socket.join(conversationId);
    });

    socket.on('message', async ({ conversationId, text }) => {
      if (!text?.trim()) return;
      const convo = await Conversation.findOne({ _id: conversationId, participants: socket.user._id });
      if (!convo) return;
      const msg = await Message.create({ conversation: convo._id, sender: socket.user._id, text: text.trim(), readBy: [socket.user._id] });
      convo.lastMessage = msg.text; convo.lastMessageAt = msg.createdAt;
      await convo.save();
      io.to(conversationId).emit('message', msg);
    });

    socket.on('typing', (conversationId) => socket.to(conversationId).emit('typing', { user: socket.user.name }));
  });
};
