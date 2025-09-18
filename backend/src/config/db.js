import mongoose from "mongoose";
import { ENV } from "./env.js";

export const connectDB = async () => {
  const uri = ENV.MONGO_URI;
  
  console.log("MONGO_URI loaded:", uri ? "Yes" : "No");
  console.log("URI preview:", uri ? uri.substring(0, 50) + "..." : "Not available");
  
  if (!uri) {
    throw new Error("MONGO_URI not set in environment variables");
  }

  try {
    console.log("Attempting to connect to MongoDB...");
    
    const conn = await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    console.log("✅ MongoDB connected successfully!");
    console.log("📍 Host:", conn.connection.host);
    console.log("🏷️  Database Name:", conn.connection.name);
    console.log("🔗 Ready State:", mongoose.connection.readyState); // 1 = connected
    console.log("📊 Collections:", Object.keys(conn.connection.collections));
    
    // Add connection event listeners for debugging
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('⚠️  MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('🔄 MongoDB reconnected');
    });

    // Test basic database operation
    try {
      await mongoose.connection.db.admin().ping();
      console.log("🏓 Database ping successful");
    } catch (pingError) {
      console.error("❌ Database ping failed:", pingError);
    }

    return conn;
    
  } catch (error) {
    console.error("❌ Error connecting to MongoDB:", error.message);
    console.error("Full error:", error);
    
    // Don't exit in development, just throw
    if (ENV.NODE_ENV === "production") {
      process.exit(1);
    } else {
      throw error;
    }
  }
};

// Add a function to check database status
export const checkDBStatus = async () => {
  try {
    const adminDb = mongoose.connection.db.admin();
    const result = await adminDb.ping();
    console.log("Database status check:", result);
    return true;
  } catch (error) {
    console.error("Database status check failed:", error);
    return false;
  }
};