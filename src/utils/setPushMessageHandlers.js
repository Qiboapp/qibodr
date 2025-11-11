import messaging from "@react-native-firebase/messaging";
import {
  isFirebaseStreamVideoMessage,
  firebaseDataHandler,
} from "@stream-io/video-react-native-sdk";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

export const setPushMessageListeners = () => {
  // Set up the background message handler for Android
  // This is crucial - handles when app is killed/background
  messaging().setBackgroundMessageHandler(async (msg) => {
    console.log("🔥 Background message received:", msg);
    if (isFirebaseStreamVideoMessage(msg)) {
      await firebaseDataHandler(msg.data);
    } else {
      // your other messages (if any)
    }
  });

  // Set up the foreground message handler for Android
  messaging().onMessage((msg) => {
    console.log("🔥 Foreground message received:", msg);
    if (isFirebaseStreamVideoMessage(msg)) {
      firebaseDataHandler(msg.data);
    } else {
      // your other messages (if any)
    }
  });

  if (Platform.OS === "ios") {
    // show notification on foreground on iOS
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        console.log("📱 iOS notification received:", notification);
        return {
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        };
      },
    });
  }
};
