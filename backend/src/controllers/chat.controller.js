// controllers/chat.controller.js
import { generateStreamToken } from "../config/stream.js";

export const getStreamToken = async (req, res) => {
  try {
    console.log("🎯 getStreamToken called");
    console.log("Auth available:", !!req.auth);
    
    // Get user ID from Clerk authentication
    let userId;
    
    if (typeof req.auth === "function") {
      try {
        const authData = req.auth();
        userId = authData?.userId;
        console.log("✅ User ID from req.auth():", userId);
      } catch (authError) {
        console.error("❌ Error calling req.auth():", authError);
        return res.status(401).json({ 
          message: "Authentication error",
          error: authError.message 
        });
      }
    } else {
      console.error("❌ req.auth is not a function:", typeof req.auth);
      return res.status(401).json({ 
        message: "Invalid authentication object" 
      });
    }
    
    if (!userId) {
      console.error("❌ No user ID found");
      return res.status(401).json({ 
        message: "Unauthorized - no user ID found" 
      });
    }

    console.log("📝 Generating Stream token for user:", userId);
    
    // Generate Stream token
    const token = generateStreamToken(userId);
    
    if (!token) {
      console.error("❌ Failed to generate token");
      return res.status(500).json({
        message: "Failed to generate stream token"
      });
    }
    
    console.log("✅ Stream token generated successfully");
    console.log("Token preview:", token.substring(0, 20) + "...");

    res.status(200).json({ 
      token,
      userId,
      streamApiKey: process.env.STREAM_API_KEY
    });
    
  } catch (error) {
    console.error("❌ Error generating stream token:", error);
    res.status(500).json({
      message: "Failed to generate stream token",
      error: error.message
    });
  }
};