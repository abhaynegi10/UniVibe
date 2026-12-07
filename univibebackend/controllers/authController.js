// controllers/authController.js
const User = require('../models/User');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const GENDERS = ['male', 'female', 'other'];
const PREFERENCES = ['male', 'female', 'any'];
const USERNAME_RE = /^[A-Za-z0-9_. -]{3,20}$/;

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.registerUser = async (req, res) => {
  const { username, password, gender, preference } = req.body || {};

  try {
    // Reject non-string input (prevents NoSQL operator injection like {"$ne": null})
    if (typeof username !== 'string' || typeof password !== 'string' ||
        typeof gender !== 'string' || typeof preference !== 'string') {
      return res.status(400).json({ success: false, message: 'Please provide username, password, gender, and preference' });
    }

    const cleanUsername = username.trim();

    if (!USERNAME_RE.test(cleanUsername)) {
      return res.status(400).json({ success: false, message: 'Username must be 3-20 characters (letters, numbers, spaces, . _ -).' });
    }
    if (password.length < 6 || password.length > 128) {
      return res.status(400).json({ success: false, message: 'Password must be 6-128 characters long.' });
    }
    if (!GENDERS.includes(gender)) {
      return res.status(400).json({ success: false, message: 'Invalid gender.' });
    }
    if (!PREFERENCES.includes(preference)) {
      return res.status(400).json({ success: false, message: 'Invalid preference.' });
    }

    const userExists = await User.findOne({ username: cleanUsername });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'Username already exists' });
    }

    // Password is hashed by the pre-save hook in the model
    await User.create({ username: cleanUsername, password, gender, preference });

    res.status(201).json({ success: true, message: 'User registered successfully' });
  } catch (error) {
    // Duplicate key from the unique index (race between findOne and create)
    if (error && error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Username already exists' });
    }
    console.error('Registration Error:', error);
    res.status(500).json({ success: false, message: 'Server Error during registration' });
  }
};

// @desc    Authenticate user & get token (Login)
// @route   POST /api/auth/login
// @access  Public
exports.loginUser = async (req, res) => {
  const { username, password } = req.body || {};

  try {
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      return res.status(400).json({ success: false, message: 'Please provide username and password' });
    }

    const user = await User.findOne({ username: username.trim() }).select('+password');

    // Generic message so we don't reveal which part was wrong
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    res.json({
      success: true,
      message: 'Login successful',
      token: generateToken(user._id),
      user: {
        _id: user._id,
        username: user.username,
        gender: user.gender,
        preference: user.preference
      },
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ success: false, message: 'Server Error during login' });
  }
};
