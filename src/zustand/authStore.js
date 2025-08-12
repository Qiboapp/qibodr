import { create } from "zustand";
import { persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isLoading: true,
      
      setUser: (newUser) => set({ user: newUser, isLoading: false }),
      
      removeUser: () => set({ user: null, isLoading: false }),
      
      setLoading: (loading) => set({ isLoading: loading }),
      
      // Helper to check if profile is complete
      isProfileComplete: () => {
        const { user } = get();
        return !!(user?.name && user?.gender);
      },
      
      // Update user profile data
      updateUserProfile: (profileData) => set((state) => ({
        user: state.user ? { ...state.user, ...profileData } : null
      })),
    }),
    {
      name: "auth-storage", // unique name for the storage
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
      // Only persist user data, not loading state
      partialize: (state) => ({ user: state.user }),
    }
  )
);