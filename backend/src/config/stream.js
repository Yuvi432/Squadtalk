// config/stream.js
import { StreamChat } from "stream-chat";
import { ENV } from "./env.js";

// Initialize Stream Chat server client
let serverClient;

try {
  console.log("🎬 Initializing Stream server client...");
  console.log("Stream API Key:", ENV.STREAM_API_KEY ? "Present" : "Missing");
  console.log("Stream API Secret:", ENV.STREAM_API_SECRET ? "Present" : "Missing");
  
  if (!ENV.STREAM_API_KEY || !ENV.STREAM_API_SECRET) {
    throw new Error("Stream API credentials are missing");
  }
  
  serverClient = StreamChat.getInstance(ENV.STREAM_API_KEY, ENV.STREAM_API_SECRET);
  console.log("✅ Stream server client initialized");
} catch (error) {
  console.error("❌ Failed to initialize Stream server client:", error);
}

// Generate a Stream token for a user
export const generateStreamToken = (userId) => {
  try {
    if (!serverClient) {
      throw new Error("Stream server client not initialized");
    }
    
    if (!userId) {
      throw new Error("User ID is required to generate token");
    }
    
    console.log("🎫 Generating Stream token for user:", userId);
    const token = serverClient.createToken(userId);
    console.log("✅ Stream token generated successfully");
    
    return token;
  } catch (error) {
    console.error("❌ Error generating Stream token:", error);
    throw error;
  }
};

// Upsert a user into Stream
export async function upsertStreamUser({ id, name, image }) {
  if (!serverClient) {
    console.error("❌ Cannot upsert user — Stream client not initialized");
    return null;
  }
  console.log("🔄 Upserting Stream user:", id);
  return serverClient.upsertUser({ id, name, image });
}

// Delete a user from Stream
export async function deleteStreamUser(id) {
  if (!serverClient) {
    console.error("❌ Cannot delete user — Stream client not initialized");
    return null;
  }
  console.log("🗑️ Deleting Stream user:", id);
  return serverClient.deleteUser(id, { mark_messages_deleted: true });
}

// Add user to all public/team channels
export async function addUserToPublicChannels(userId) {
  if (!serverClient) {
    console.error("❌ Cannot add user to channels — Stream client not initialized");
    return null;
  }
  console.log("➕ Adding user to public channels:", userId);
  const channels = await serverClient.queryChannels({ type: "team" }, {}, { limit: 50 });
  await Promise.all(channels.map(ch => serverClient.addMembers(ch.id, [userId])));
  console.log(`✅ User ${userId} added to ${channels.length} channels`);
  return true;
}

export { serverClient };
