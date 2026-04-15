// ================= USER MODEL =================

// Import mongoose to define the schema/structure of our MongoDB documents
const mongoose = require('mongoose');

// -----------------------------------------------
// 📌 WHAT IS A SCHEMA?
// A Schema defines the shape of a document (row) in MongoDB.
// Think of it like a blueprint/template for every user record.
// -----------------------------------------------

const userSchema = new mongoose.Schema(
  {
    // User's display name — required string
    name: {
      type: String,
      required: [true, 'Name is required'], // custom error message
      trim: true,                            // removes extra whitespace
    },

    // Age — optional number field
    age: {
      type: Number,
    },

    // Course — optional string field
    course: {
      type: String,
    },

    // Email — must be unique across all users
    // We use this as the "username" for login
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,   // no two users can have the same email
      lowercase: true // always store emails in lowercase
    },

    // -----------------------------------------------
    // 🔐 PASSWORD FIELD
    // We NEVER store plain text passwords.
    // The actual hashing happens in auth.controller.js using bcrypt.
    // This field just stores whatever string we give it (the hashed version).
    // -----------------------------------------------
    password: {
      type: String,
      required: [true, 'Password is required'],
    },

    // -----------------------------------------------
    // 👑 ROLE FIELD
    // Role-Based Access Control (RBAC) means different users
    // get different levels of access based on their "role".
    //
    // Example roles:
    //  - "user"  → can only access their own data
    //  - "admin" → can access everything
    //
    // 'enum' restricts the value to only these two options.
    // 'default' means if no role is provided, they become a "user".
    // -----------------------------------------------
    role: {
      type: String,
      enum: ['user', 'admin'], // only these two values are allowed
      default: 'user',         // new accounts are regular users by default
    },
  },
  {
    // -----------------------------------------------
    // 📅 TIMESTAMPS
    // Mongoose automatically adds:
    //   createdAt → when the document was first created
    //   updatedAt → when the document was last modified
    // -----------------------------------------------
    timestamps: true,
  }
);

// Create the model from the schema
// 'User' is the model name → MongoDB will create a collection called "users"
const User = mongoose.model('User', userSchema);

// Export so other files can import and use this model
module.exports = User;