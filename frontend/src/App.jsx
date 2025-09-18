// src/App.jsx
import { useAuth, useUser } from "@clerk/clerk-react";
import * as Sentry from "@sentry/react";
import { Navigate, Route, Routes } from "react-router";
import { useEffect } from "react";
import AuthPage from "./pages/AuthPage";
import CallPage from "./pages/CallPage";
import HomePage from "./pages/HomePage";

const SentryRoutes = Sentry.withSentryReactRouterV7Routing(Routes);

/**
 * SyncUser: posts the current Clerk user to backend to create/update DB record.
 * Renders nothing; runs automatically when `user` becomes available.
 */
function SyncUser() {
  const { user } = useUser();
  const { getToken } = useAuth(); // Add this to get auth token

  useEffect(() => {
    if (!user) return;

    const email =
      user.primaryEmailAddress?.emailAddress ||
      user.emailAddresses?.[0]?.emailAddress ||
      "";
    const name = user.fullName || user.username || user.id || "";
    const image = user.imageUrl || "";

    console.log("SyncUser: User data extracted:", { 
      clerkId: user.id, 
      email, 
      name, 
      image: image ? "Present" : "Missing",
      hasUser: !!user 
    });

    if (!email || !name) {
      console.warn("User data missing required fields", { email, name, image });
      return;
    }

    (async () => {
      try {
        console.log("SyncUser: Starting API call...");
        console.log("API URL:", `${import.meta.env.VITE_API_BASE_URL}/users`);
        
        // Get the auth token from Clerk
        const token = await getToken();
        console.log("Auth token:", token ? "Present" : "Missing");

        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/users`, {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            // Include Clerk authorization header
            ...(token && { "Authorization": `Bearer ${token}` })
          },
          credentials: "include",
          body: JSON.stringify({
            clerkId: user.id,
            email,
            name,
            image: image || "https://via.placeholder.com/150", // Fallback image
          }),
        });

        console.log("API Response status:", response.status);
        
        if (!response.ok) {
          const errorText = await response.text();
          console.error("API Error:", response.status, errorText);
          throw new Error(`HTTP ${response.status}: ${errorText}`);
        }

        const result = await response.json();
        console.log("✅ User sync successful:", result);
        
      } catch (err) {
        console.error("❌ User sync failed:", err);
        console.error("Error details:", {
          message: err.message,
          stack: err.stack
        });
      }
    })();
  }, [user, getToken]); // Add getToken to dependencies

  return null;
}

const App = () => {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) return null;

  return (
    <>
      {isSignedIn && <SyncUser />}
      <SentryRoutes>
        <Route
          path="/"
          element={isSignedIn ? <HomePage /> : <Navigate to={"/auth"} replace />}
        />
        <Route
          path="/auth"
          element={!isSignedIn ? <AuthPage /> : <Navigate to={"/"} replace />}
        />
        <Route
          path="/call/:id"
          element={isSignedIn ? <CallPage /> : <Navigate to={"/auth"} replace />}
        />
        <Route
          path="*"
          element={
            isSignedIn ? (
              <Navigate to={"/"} replace />
            ) : (
              <Navigate to={"/auth"} replace />
            )
          }
        />
      </SentryRoutes>
    </>
  );
};

export default App;