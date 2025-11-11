import {
  StreamVideoClient,
  StreamVideoRN,
} from "@stream-io/video-react-native-sdk";
import { AndroidImportance } from "@notifee/react-native";
import { router } from "expo-router";
import { useAuthStore } from "../zustand/authStore";
import { getStreamVideoToken } from "./streamTokenProvider";

const STREAM_API_KEY = "rdwcwbcckh4t";

export function setPushConfig() {
  StreamVideoRN.setPushConfig({
    isExpo: true,
    ios: {
      pushProviderName: __DEV__ ? "apn-video-staging" : "apn-video-production",
    },
    android: {
      smallIcon: "ic_launcher",
      pushProviderName: "qibofirebase",
      incomingCallChannel: {
        id: "stream_incoming_call",
        name: "Incoming call notifications",
        importance: AndroidImportance.HIGH,
      },
      incomingCallNotificationTextGetters: {
        getTitle: (userName) => `Incoming call from ${userName}`,
        getBody: () => "Tap to answer the call",
        getAcceptButtonTitle: () => "Accept",
        getDeclineButtonTitle: () => "Decline",
      },
    },
    // ✅ Pull user data directly from Zustand
    createStreamVideoClient: async () => {
      const { user } = useAuthStore.getState();

      if (!user?.uid) return undefined;

      const response = await getStreamVideoToken();

      return StreamVideoClient.getOrCreateInstance({
        apiKey: STREAM_API_KEY,
        user: { id: user.uid, name: user.name || "Guest" },
        token: response?.token,
      });
    },
  });
}
