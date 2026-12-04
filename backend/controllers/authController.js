const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, verifiedAgent: u.verifiedAgent });

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role, agency } = req.body;
  const safeRole = ['buyer', 'owner', 'agent'].includes(role) ? role : 'buyer'; // admin can't self-register
  const user = await User.create({ name, email, password, phone, agency, role: safeRole });
  res.status(201).json({ token: generateToken(user._id), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await user.matchPassword(req.body.password))) return res.status(401).json({ message: 'Invalid credentials' });
  if (user.blocked) return res.status(403).json({ message: 'Account blocked' });
  res.json({ token: generateToken(user._id), user: publicUser(user) });
});

exports.me = (req, res) => res.json({ user: publicUser(req.user) });
