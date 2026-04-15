// ================= AUTH MIDDLEWARE =================

// -----------------------------------------------
// 📌 WHAT IS MIDDLEWARE?
//
// Middleware is a function that runs BETWEEN the request and the route handler.
// It has access to (req, res, next).
//
// Calling next() → moves to the next middleware or route handler
// NOT calling next() → the request stops here (we send a response instead)
//
// Example flow for a protected route:
//
//   Client Request
//       ↓
//   [verifyToken middleware]  ← checks if token is valid
//       ↓ (if valid, calls next())
//   [Route Handler]           ← runs the actual logic
//       ↓
//   Client Response
// -----------------------------------------------

// Import jsonwebtoken to verify tokens
const jwt = require('jsonwebtoken');


// -----------------------------------------------
// 🛡️ MIDDLEWARE 1: verifyToken
// Purpose: Check if the request has a valid JWT token
// Use on: Any route that requires the user to be logged in
// -----------------------------------------------
const verifyToken = (req, res, next) => {

  // ---- STEP 1: Get token from the request header ----
  // Convention: clients send the token in the "Authorization" header like this:
  //   Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
  //
  // "Bearer" just means "I am the bearer (holder) of this token"
  const authHeader = req.headers['authorization'];

  // ---- STEP 2: Extract just the token part ----
  // authHeader looks like: "Bearer <token>"
  // We split by space and take index [1] to get just the token string
  const token = authHeader && authHeader.split(' ')[1];

  // ---- STEP 3: Check if token exists ----
  if (!token) {
    // 401 Unauthorized → no token was provided at all
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  // ---- STEP 4: Verify the token ----
  // jwt.verify(token, secretKey, callback)
  // This checks:
  //   a) Was this token signed with our JWT_SECRET? (not a fake/forged token)
  //   b) Has the token expired?
  //
  // If valid → decoded = the payload we originally embedded (userId, role)
  // If invalid → error is thrown
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ---- STEP 5: Attach decoded data to the request object ----
    // By attaching to req.user, every route handler after this
    // middleware can access req.user.userId and req.user.role
    // without having to re-decode the token
    req.user = decoded;

    // ---- STEP 6: Pass control to the next middleware or route ----
    next();

  } catch (error) {
    // 403 Forbidden → token exists but is invalid or expired
    return res.status(403).json({ message: 'Invalid or expired token.' });
  }
};


// -----------------------------------------------
// 👑 MIDDLEWARE 2: authorizeRoles
// Purpose: Restrict access to specific roles only
// Use: authorizeRoles('admin') or authorizeRoles('admin', 'moderator')
//
// This is a "middleware factory" — a function that RETURNS a middleware.
// We pass the allowed roles as arguments.
//
// Example usage in a route:
//   app.delete('/api/users/:id', verifyToken, authorizeRoles('admin'), handler)
//   → only admins can delete users
// -----------------------------------------------
const authorizeRoles = (...allowedRoles) => {
  // This inner function IS the actual middleware
  return (req, res, next) => {

    // req.user was set by verifyToken middleware above
    // If verifyToken didn't run first, req.user won't exist
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated.' });
    }

    // Check if the user's role is in the list of allowed roles
    // Example: allowedRoles = ['admin']
    //          req.user.role = 'user'
    //          → includes('user') is false → access denied
    const isAllowed = allowedRoles.includes(req.user.role);

    if (!isAllowed) {
      // 403 Forbidden → authenticated but not authorized
      return res.status(403).json({
        message: `Access denied. Requires one of these roles: ${allowedRoles.join(', ')}`,
      });
    }

    // Role is allowed → continue to route handler
    next();
  };
};


// Export both middleware functions
module.exports = { verifyToken, authorizeRoles };