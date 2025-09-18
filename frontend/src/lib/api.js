// lib/api.js
import { axiosInstance } from "./axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// This function will be called from React Query, but we need the Clerk token
// We'll get it from the component context instead
export async function getStreamToken(clerkToken, userData = {}) {
  try {
    console.log("🎯 Requesting Stream token...");
    
    const response = await fetch(`${API_BASE_URL}/chat/token`, {
      method: 'POST', // Changed to POST to send user data
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${clerkToken}`,
      },
      body: JSON.stringify(userData), // Send user data for Stream upsert
    });

    console.log("📡 Stream token response status:", response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error("❌ Stream token request failed:", response.status, errorText);
      throw new Error(`Failed to get Stream token: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log("✅ Stream token received:", { 
      hasToken: !!data.token,
      userId: data.userId 
    });

    return data;
  } catch (error) {
    console.error("❌ getStreamToken failed:", error);
    throw error;
  }
}

// Keep other API functions using axios if they don't need special auth handling
export async function otherApiFunction() {
  const response = await axiosInstance.get("/other-endpoint");
  return response.data;
}