import { View, Text, ActivityIndicator } from "react-native";
import React, { useEffect } from "react";
import { StreamVideo } from "@stream-io/video-react-native-sdk";
import { useAuthStore } from "../zustand/authStore";
import { useVideoClientStore } from "../zustand/videoClientStore";

const VideoProvider = ({ children }) => {
  const user = useAuthStore((state) => state.user);
  const { videoClient, initClient, isLoading } = useVideoClientStore();

  // console.log("user:", user?.uid);

  useEffect(() => {
    if (user) {
      initClient(user); // 🔹 initialize only once per user
    }
  }, [user?.uid]);

  if (isLoading) {
    return (
      <View className="flex-1 justify-center items-center">
        <ActivityIndicator size="large" color="#000" />
        <Text>Initializing Video Client...</Text>
      </View>
    );
  }

  if (!user) return <>{children}</>;

  if (!videoClient) {
    return (
      <View className="flex-1 justify-center items-center">
        <Text>Failed to initialize video client</Text>
        <Text className="text-sm text-gray-500 mt-2">Please try again</Text>
      </View>
    );
  }

  return <StreamVideo client={videoClient}>{children}</StreamVideo>;
};

export default VideoProvider;
