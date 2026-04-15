// ================= IMPORTS =================

const express = require('express');
const User = require('./models/user.model');

// -----------------------------------------------
// 🆕 Import our new auth router and middleware
// -----------------------------------------------

// Auth routes handle /register and /login
const authRoutes = require('./routes/auth.routes');

// verifyToken  → checks if user is logged in (has a valid JWT)
// authorizeRoles → checks if user has the right role
const { verifyToken, authorizeRoles } = require('./middleware/auth.middleware');

const app = express();


// ================= MIDDLEWARE =================

app.use(express.json());


// ================= AUTH ROUTES =================

// -----------------------------------------------
// 📌 Mount auth routes at /api/auth
//
// This means:
//   POST /api/auth/register → handled by auth.controller.js → register()
//   POST /api/auth/login    → handled by auth.controller.js → login()
//
// These are PUBLIC routes — no token required.
// Anyone can register or log in.
// -----------------------------------------------
app.use('/api/auth', authRoutes);


// ================= PROTECTED USER ROUTES =================

// -----------------------------------------------
// 🔐 HOW TO PROTECT A ROUTE
//
// Add middleware BEFORE your route handler:
//
//   app.get('/route', verifyToken, routeHandler)
//                     ↑
//                     runs first — blocks unauthenticated users
//
//   app.get('/route', verifyToken, authorizeRoles('admin'), routeHandler)
//                                  ↑
//                                  runs second — blocks non-admins
// -----------------------------------------------


// 🔹 GET all users
// Protected: only logged-in ADMINS can see all users
// Middleware chain: verifyToken → authorizeRoles('admin') → handler
app.get('/api/users', verifyToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const users = await User.find().select('-password'); // exclude passwords from response
    res.json(users);
  } catch (error) {
    res.status(500).send(error.message);
  }
});


// 🔹 GET single user by ID
// Protected: any logged-in user can access this
// But we also add a check: regular users can only see THEIR OWN profile
app.get('/api/users/:id', verifyToken, async (req, res) => {
  try {

    // -----------------------------------------------
    // 🛡️ OWNERSHIP CHECK
    // req.user is set by verifyToken middleware
    // req.user.userId = the ID from the JWT token (the logged-in user)
    // req.params.id   = the ID in the URL being requested
    //
    // If they don't match AND the user isn't an admin → deny access
    // This prevents user A from reading user B's profile
    // -----------------------------------------------
    const isOwner = req.user.userId === req.params.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You can only view your own profile.' });
    }

    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).send('User not found');
    }

    res.json(user);

  } catch (error) {
    res.status(500).send(error.message);
  }
});


// 🔹 POST create user
// This is now handled by /api/auth/register
// But we keep this route for admins to manually create users
// Protected: only admins can directly create users this way
app.post('/api/users', verifyToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const newUser = await User.create({
      name: req.body.name,
      age: req.body.age,
      course: req.body.course,
      email: req.body.email,
      password: req.body.password,
      role: req.body.role,
    });

    res.status(201).json(newUser);
  } catch (error) {
    res.status(400).send(error.message);
  }
});


// 🔹 PATCH update user
// Protected: users can update their own profile, admins can update anyone
app.patch('/api/users/:id', verifyToken, async (req, res) => {
  try {

    const isOwner = req.user.userId === req.params.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'You can only update your own profile.' });
    }

    // -----------------------------------------------
    // 🚫 PREVENT ROLE ESCALATION
    // A regular user should NOT be able to change their own role to 'admin'
    // Only an admin can change someone's role
    // -----------------------------------------------
    if (req.body.role && !isAdmin) {
      return res.status(403).json({ message: 'You are not allowed to change roles.' });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).send('User not found');
    }

    res.json(updatedUser);

  } catch (error) {
    res.status(400).send(error.message);
  }
});


// 🔹 DELETE user
// Protected: only admins can delete users
app.delete('/api/users/:id', verifyToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);

    if (!deletedUser) {
      return res.status(404).send('User not found');
    }

    res.send('User deleted');
  } catch (error) {
    res.status(500).send(error.message);
  }
});


// ================= EXPORT APP =================
module.exports = app;