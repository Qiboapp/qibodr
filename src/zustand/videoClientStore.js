import { create } from "zustand";
import { persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StreamVideoClient } from "@stream-io/video-react-native-sdk";
import { getStreamVideoToken } from "../utils/streamTokenProvider";

const apiKey = "rdwcwbcckh4t";

export const useVideoClientStore = create(
  persist(
    (set, get) => ({
      videoClient: null,
      videoToken: null,
      isLoading: false,

      // Initialize client for a given user
      initClient: async (user) => {
        if (!user) return;

        // Already initialized
        if (get().videoClient) return get().videoClient;

        set({ isLoading: true });

        console.log("REACH HERE");

        let token = get().videoToken;

        console.log("TOKEN:", token);

        if (!token) {
          const response = await getStreamVideoToken();
          token = response?.token;
          if (!token) {
            set({ isLoading: false });
            return null;
          }
          set({ videoToken: token });
        }

        const client = StreamVideoClient.getOrCreateInstance({
          apiKey,
          user: {
            id: user.uid,
            name: user.name,
            image: user?.profilePhoto || "https://i.imgur.com/fR9Jz14.png",
          },
          token,
        });

        set({ videoClient: client, isLoading: false });
        return client;
      },


      clearClient: () => set({ videoClient: null, videoToken: null }),
    }),
    {
      name: "video-storage",
      storage: {
        getItem: async (name) => {
          const value = await AsyncStorage.getItem(name);
          return value ? JSON.parse(value) : null;
        },
        setItem: async (name, value) => {
          await AsyncStorage.setItem(name, JSON.stringify(value));
        },
        removeItem: async (name) => {
          await AsyncStorage.removeItem(name);
        },
      },
      partialize: (state) => ({
        videoToken: state.videoToken,
      }),
    }
  )
);
