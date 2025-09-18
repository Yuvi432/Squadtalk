import express from "express";
import UserDefault, { User as UserNamed } from "../models/user.model.js";

const User = UserDefault || UserNamed;
const router = express.Router();

// Add a GET route to fetch users (for testing)
router.get("/", async (req, res) => {
  try {
    console.log("Fetching all users...");
    const users = await User.find();
    console.log(`Found ${users.length} users in database`);
    return res.json({ success: true, count: users.length, users });
  } catch (err) {
    console.error("Error fetching users:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Enhanced POST route with better logging
router.post("/", async (req, res) => {
  try {
    console.log("POST /api/users called with body:", req.body);
    console.log("Auth object:", req.auth ? "Available" : "Not available");
    
    // Clerk: prefer req.auth() (function) when available
    const clerkId = (typeof req.auth === "function" && req.auth().userId) || req.body.clerkId;
    
    console.log("Extracted clerkId:", clerkId);
    
    if (!clerkId) {
      console.log("No clerkId found - returning error");
      return res.status(400).json({ error: "clerkId required" });
    }

    const { email, name, image } = req.body;
    console.log("User data:", { email, name, image, clerkId });
    
    // Check if user already exists
    const existingUser = await User.findOne({ clerkId });
    console.log("Existing user:", existingUser ? "Found" : "Not found");
    
    const u = await User.findOneAndUpdate(
      { clerkId },
      { $set: { email, name, image } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    
    console.log("Saved/Updated user:", u);
    console.log("Database operation successful");
    
    return res.json({ success: true, user: u });
  } catch (err) {
    console.error("User save error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Add a test route to check database connection
router.get("/test", async (req, res) => {
  try {
    const count = await User.countDocuments();
    const dbState = User.db.readyState; // 1 = connected, 0 = disconnected
    
    return res.json({
      message: "Database test successful",
      userCount: count,
      dbConnected: dbState === 1,
      dbState: dbState
    });
  } catch (err) {
    console.error("Database test error:", err);
    return res.status(500).json({ error: err.message });
  }
});

export default router;