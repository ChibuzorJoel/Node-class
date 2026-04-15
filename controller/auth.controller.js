// ================= AUTH CONTROLLER =================

// -----------------------------------------------
// 📦 IMPORTS
// -----------------------------------------------

// bcrypt is a library for hashing (encrypting) passwords
// "Hashing" turns a plain password like "mypassword123"
// into a scrambled string like "$2b$10$Xyz...abc"
// The process is ONE-WAY — you cannot reverse a hash back to the original.
// This protects users even if your database is ever stolen.
const bcrypt = require('bcryptjs');

// jsonwebtoken lets us CREATE and VERIFY tokens
// A JWT token is like a digital ID card the server gives after login
// The client sends it back on every request to prove who they are
const jwt = require('jsonwebtoken');

// Our User model to interact with MongoDB
const User = require('../models/user.model');


// -----------------------------------------------
// 🔑 WHAT IS JWT?
//
// JWT = JSON Web Token
// It has 3 parts separated by dots:  HEADER.PAYLOAD.SIGNATURE
//
//   HEADER   → algorithm used (e.g., HS256)
//   PAYLOAD  → data we store inside (e.g., userId, role)
//   SIGNATURE → a secret stamp that proves the token wasn't tampered with
//
// Example token:
//   eyJhbGci....  eyJ1c2VySW...  SflKxwRJS...
//   [HEADER]      [PAYLOAD]      [SIGNATURE]
//
// Flow:
//  1. User logs in with email + password
//  2. Server verifies password → creates a token → sends it back
//  3. Client stores the token (usually in localStorage or a cookie)
//  4. On every protected request, client sends:
//       Authorization: Bearer <token>
//  5. Server verifies the token → allows or denies access
// -----------------------------------------------


// -----------------------------------------------
// 📝 REGISTER CONTROLLER
// Endpoint: POST /api/auth/register
// Purpose: Create a new user account with a hashed password
// -----------------------------------------------
const register = async (req, res) => {
  try {
    // Destructure fields from the request body
    const { name, email, password, age, course, role } = req.body;

    // ---- STEP 1: Check if user already exists ----
    // We don't want two accounts with the same email
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      // 409 Conflict → resource already exists
      return res.status(409).json({ message: 'Email already registered' });
    }

    // ---- STEP 2: Hash the password ----
    // bcrypt.hash(password, saltRounds)
    //
    // What is a "salt"?
    // A salt is a random string added to the password BEFORE hashing.
    // This ensures two users with the same password get DIFFERENT hashes.
    //
    // saltRounds = 10 means the hashing runs 2^10 (1024) iterations.
    // Higher = more secure but slower. 10 is the industry standard.
    //
    // Example:
    //   Input:  "mypassword123"
    //   Output: "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"
    const hashedPassword = await bcrypt.hash(password, 10);

    // ---- STEP 3: Save the user to MongoDB ----
    // We store hashedPassword, NOT the original password
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword, // ← always store the HASH, never plain text
      age,
      course,
      role, // if not provided, the model defaults to "user"
    });

    // ---- STEP 4: Send back success (don't include the password) ----
    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// -----------------------------------------------
// 🔓 LOGIN CONTROLLER
// Endpoint: POST /api/auth/login
// Purpose: Verify credentials and return a JWT token
// -----------------------------------------------
const login = async (req, res) => {
  try {
    // Destructure credentials from request body
    const { email, password } = req.body;

    // ---- STEP 1: Find the user by email ----
    const user = await User.findOne({ email });

    if (!user) {
      // 401 Unauthorized → wrong credentials
      // We say "Invalid credentials" instead of "Email not found"
      // to avoid revealing which part is wrong (security best practice)
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // ---- STEP 2: Compare the provided password with the stored hash ----
    // bcrypt.compare(plainPassword, hashedPassword)
    // This re-hashes the plain password with the same salt and compares.
    // Returns true if they match, false if not.
    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // ---- STEP 3: Create a JWT token ----
    // jwt.sign(payload, secretKey, options)
    //
    //   payload   → data to embed in the token (keep it small, no sensitive data)
    //   secretKey → a secret string only the SERVER knows (stored in .env)
    //               if someone gets this key, they can forge tokens!
    //   expiresIn → how long the token is valid
    //               "1d" = 1 day, "7d" = 7 days, "1h" = 1 hour
    const token = jwt.sign(
      {
        userId: user._id,   // embed user's ID so we can look them up later
        role: user.role,    // embed role so we can check permissions later
      },
      process.env.JWT_SECRET,  // secret key from .env file
      { expiresIn: '1d' }      // token expires after 1 day
    );

    // ---- STEP 4: Send the token back to the client ----
    // The client must store this token and send it with future requests
    res.status(200).json({
      message: 'Login successful',
      token, // shorthand for token: token
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// Export both functions so routes can use them
module.exports = { register, login };