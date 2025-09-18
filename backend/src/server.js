import "../instrument.mjs";
import express from "express";
import mongoose from "mongoose";
import { ENV } from "./config/env.js";
import { connectDB, checkDBStatus } from "./config/db.js";
import { clerkMiddleware } from "@clerk/express";
import { functions, inngest } from "./config/inngest.js";
import { serve } from "inngest/express";
import chatRoutes from "./routes/chat.route.js";
import userRoutes from "./routes/user.route.js";
import * as Sentry from "@sentry/node";
import cors from "cors";

const app = express();

// JSON parser
app.use(express.json());

// CORS and Clerk middleware
app.use(cors({ origin: ENV.CLIENT_URL, credentials: true }));
app.use(clerkMiddleware());

// Basic routes
app.get("/debug-sentry", (req, res) => {
  throw new Error("My first Sentry Error");
});

app.get("/", (req, res) => {
  res.send("Hey, welcome to SquadTalk!");
});

// Add database status route
app.get("/api/db-status", async (req, res) => {
  try {
    const isConnected = await checkDBStatus();
    res.json({
      connected: isConnected,
      readyState: mongoose.connection.readyState,
      host: mongoose.connection.host,
      name: mongoose.connection.name,
      collections: Object.keys(mongoose.connection.collections)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mounted routers
app.use("/api/inngest", serve({ client: inngest, functions }));
app.use("/api/chat", chatRoutes);
app.use("/api/users", userRoutes);

// Sentry error handler
Sentry.setupExpressErrorHandler(app);

const startServer = async () => {
  try {
    console.log("🚀 Starting SquadTalk server...");
    console.log("🌍 Environment:", ENV.NODE_ENV);
    console.log("🔌 Port:", ENV.PORT);
    
    // Connect to database
    await connectDB();
    console.log("✅ Database connection established");
    
    // Additional database check
    setTimeout(async () => {
      console.log("🔍 Performing database health check...");
      const status = await checkDBStatus();
      console.log("🏥 Database health:", status ? "Healthy" : "Unhealthy");
    }, 2000);
    
    if (ENV.NODE_ENV !== "production") {
      app.listen(ENV.PORT, () => {
        console.log("🎉 Server running on port:", ENV.PORT);
        console.log("🌐 Client URL:", ENV.CLIENT_URL);
        console.log("📊 Test routes available:");
        console.log("   - GET /api/users (fetch all users)");
        console.log("   - GET /api/users/test (database test)");
        console.log("   - GET /api/db-status (database status)");
        console.log("   - POST /api/users (create user)");
      });
    }
  } catch (error) {
    console.error("💥 Error starting server:", error);
    process.exit(1);
  }
};

startServer();

export default app;