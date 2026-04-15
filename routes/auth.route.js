// ================= AUTH ROUTES =================

// Import Express and create a router
// A Router is like a mini app — it handles a group of related routes
const express = require('express');
const router = express.Router();

// Import the controller functions we wrote
const { register, login } = require('../controller/auth.controller');

// -----------------------------------------------
// 📌 ROUTE STRUCTURE
//
// These routes will be mounted at /api/auth in app.js
// So the full paths will be:
//   POST /api/auth/register → create a new account
//   POST /api/auth/login    → login and get a token
// -----------------------------------------------

// Register a new user
// No middleware needed — this is a public route
router.post('/register', register);

// Login with existing credentials
// No middleware needed — this is also public
router.post('/login', login);

// Export the router so app.js can use it
module.exports = router;