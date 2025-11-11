import { create } from "zustand";
import { persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useVideoClientStore } from "./videoClientStore";

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false, // 🔥 start false, no blocking spinner on cold start

      setUser: (newUser) => set({ user: newUser, isLoading: false }),

      removeUser: () => {
        console.log("Removing user...");
        set({ user: null, isLoading: false });
        useVideoClientStore.getState().clearClient();

        // Verify after a short delay
        setTimeout(async () => {
          const stored = await AsyncStorage.getItem("auth-storage");
          console.log("Stored after removal:", stored); // Should be {"state":{"user":null},"version":0}
        }, 100);
      },

      setLoading: (loading) => set({ isLoading: loading }),

      // Helper to check if profile is complete
      isProfileComplete: () => {
        const { user } = get();
        return !!(user?.name && user?.gender);
      },

      // Update user profile data
      updateUserProfile: (profileData) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...profileData } : null,
        })),
    }),
    {
      name: "auth-storage",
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
      partialize: (state) => ({ user: state.user }),

      // 🔥 optional: handle rehydration explicitly
      onRehydrateStorage: () => (state) => {
        if (state?.user) {
          // console.log("USER:", state.user);
          // We already have a user in storage, no need for a loader
          set({ isLoading: false });
        }
      },
    }
  )
);
