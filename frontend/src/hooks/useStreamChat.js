import { useState, useEffect } from "react";
import { StreamChat } from "stream-chat";
import { useUser, useAuth } from "@clerk/clerk-react";
import { useQuery } from "@tanstack/react-query";
import { getStreamToken } from "../lib/api";
import * as Sentry from "@sentry/react";

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

// this hook is used to connect the current user to the Stream Chat API
// so that users can see each other's messages, send messages to each other, get realtime updates, etc.
// it also handles the disconnection when the user leaves the page
export const useStreamChat = () => {
  const { user } = useUser();
  const { getToken, isSignedIn } = useAuth();
  const [chatClient, setChatClient] = useState(null);
  const [clerkToken, setClerkToken] = useState(null);

  // Get Clerk token first
  useEffect(() => {
    const fetchClerkToken = async () => {
      if (user?.id && isSignedIn) {
        try {
          const token = await getToken();
          console.log("🔑 Clerk token obtained:", token ? "Present" : "Missing");
          setClerkToken(token);
        } catch (error) {
          console.error("❌ Failed to get Clerk token:", error);
        }
      }
    };

    fetchClerkToken();
  }, [user?.id, isSignedIn, getToken]);

  // fetch stream token using react-query, but only when we have the Clerk token
  const {
    data: tokenData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["streamToken", clerkToken, user?.id],
    queryFn: () => getStreamToken(clerkToken, {
      name: user?.fullName ?? user?.username ?? user?.primaryEmailAddress?.emailAddress ?? user?.id,
      image: user?.imageUrl,
    }),
    enabled: !!user?.id && !!clerkToken, // only run when we have both user and Clerk token
    retry: 3,
    retryDelay: 1000,
  });

  // init stream chat client
  useEffect(() => {
    if (!tokenData?.token || !user?.id || !STREAM_API_KEY) {
      console.log("⏳ Waiting for:", {
        hasToken: !!tokenData?.token,
        hasUser: !!user?.id,
        hasApiKey: !!STREAM_API_KEY
      });
      return;
    }

    console.log("🚀 Initializing Stream Chat client...");
    const client = StreamChat.getInstance(STREAM_API_KEY);
    let cancelled = false;

    const connect = async () => {
      try {
        console.log("🔗 Connecting user to Stream...");
        await client.connectUser(
          {
            id: user.id,
            name:
              user.fullName ??
              user.username ??
              user.primaryEmailAddress?.emailAddress ??
              user.id,
            image: user.imageUrl ?? undefined,
          },
          tokenData.token
        );
        
        if (!cancelled) {
          console.log("✅ Successfully connected to Stream Chat");
          setChatClient(client);
        }
      } catch (error) {
        console.error("❌ Error connecting to Stream:", error);
        Sentry.captureException(error, {
          tags: { component: "useStreamChat" },
          extra: {
            context: "stream_chat_connection",
            userId: user?.id,
            streamApiKey: STREAM_API_KEY ? "present" : "missing",
            errorMessage: error.message,
          },
        });
      }
    };

    connect();

    // cleanup
    return () => {
      cancelled = true;
      if (client) {
        console.log("🧹 Disconnecting from Stream Chat");
        client.disconnectUser().catch(console.error);
      }
    };
  }, [tokenData?.token, user?.id]);

  // Additional cleanup on unmount
  useEffect(() => {
    return () => {
      if (chatClient) {
        console.log("🧹 Final cleanup - disconnecting Stream Chat");
        chatClient.disconnectUser().catch(console.error);
        setChatClient(null);
      }
    };
  }, []);

  return { chatClient, isLoading: isLoading || !clerkToken, error };
};