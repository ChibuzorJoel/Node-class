// ================= IMPORT DEPENDENCIES =================

// Import mongoose (ODM - Object Data Modeling tool for MongoDB)
// It helps us connect Node.js to MongoDB and work with schemas/models
const mongoose = require('mongoose');

// Import the Express app from app.js
// app.js contains routes, middleware, and API logic
const app = require('./app');


// ================= CONFIGURATION =================

// Define the port where the server will run
// 3000 means the API will run on http://localhost:3000
const PORT = 3000;

// MongoDB connection string
// This tells mongoose:
// - use local MongoDB (127.0.0.1)
// - connect to database named "userDB"
// If "userDB" doesn't exist, MongoDB will create it automatically
const MONGO_URI = 'mongodb://127.0.0.1:27017/userDB';


// ================= DATABASE CONNECTION =================

// Connect to MongoDB using mongoose
// mongoose.connect() returns a Promise
// .then() runs when connection is successful
// .catch() runs if there is an error

mongoose.connect(MONGO_URI)

  .then(() => {

    // This message confirms MongoDB is connected successfully
    console.log('✅ MongoDB Connected');

    // Start the Express server ONLY AFTER database connects
    // This is best practice so app does not run without DB
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });

  })

  .catch((error) => {

    // If MongoDB fails to connect, show error
    // Server will NOT start
    console.error('❌ MongoDB connection error:', error);

  });