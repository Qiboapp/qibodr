import { User } from "@stream-io/video-react-native-sdk";
import { router } from "expo-router";

/**
 * This is used to run the navigation logic from root level
 */
export const staticNavigateToActiveCall = () => {
  const intervalId = setInterval(async () => {
    // add any requirements here (like authentication)
    // if (GlobalState.hasAuthentication) {
    clearInterval(intervalId);
    router.push("/(app)/(protected)/incomingCall");
    // }
  }, 300);
};
