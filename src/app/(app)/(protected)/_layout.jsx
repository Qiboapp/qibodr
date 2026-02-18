import { Stack } from "expo-router";
import VideoProvider from "../../../context/VideoProvider";
import CallProvider from "../../../context/CallProvider";
import { Platform, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { PermissionsAndroid } from "react-native";
import BottomSheetProvider from "../../../context/BottomSheetContext";
import { useEffect, useRef } from "react";
import { router } from "expo-router";
import {
  CallingState,
  StreamCall,
  useCall,
  useCallStateHooks,
  useCalls,
  RingingCallContent,
} from "@stream-io/video-react-native-sdk";
import { SafeAreaView } from "react-native-safe-area-context";
import { useConsultation } from "../../../hooks/useConsultation";
import * as Notifications from "expo-notifications";

const requestNotificationPermissions = async () => {
  if (Platform.OS === "android") {
    try {
      const granted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
      );

      if (!granted) {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          {
            title: "Notification Permission",
            message:
              "This app needs notification access to show incoming calls",
            buttonNeutral: "Ask Me Later",
            buttonNegative: "Cancel",
            buttonPositive: "OK",
          }
        );

        if (result === PermissionsAndroid.RESULTS.GRANTED) {
          console.log("Notification permission granted");
        } else {
          console.log("Notification permission denied");
        }
      }
    } catch (error) {
      console.warn("Error requesting notification permission:", error);
    }
  } else if (Platform.OS === "ios") {
    const { status } = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });

    if (status === "granted") {
      console.log("iOS notification permission granted");
    } else {
      console.log("iOS notification permission denied");
    }
  }
};

// This component handles incoming call UI - must be inside VideoProvider
const IncomingCallHandler = () => {
  const calls = useCalls();

  // No active calls
  if (calls.length === 0) {
    return null;
  }

  // Get the first call (most recent)
  const call = calls[0];

  return (
    <StreamCall call={call}>
      <CallUI />
    </StreamCall>
  );
};

const CallUI = () => {
  const call = useCall();
  const { useCallCallingState } = useCallStateHooks();
  const callingState = useCallCallingState();
  const hasNavigated = useRef(false);

  if (!call) return null;

  // Check if this is an incoming call (not created by current user)
  const isIncomingCall = call.data?.created_by.id !== call.currentUserId;

  // 🔹 Navigate when callingState changes
  useEffect(() => {
    // if (
    //   (callingState === CallingState.JOINED ||
    //     callingState === CallingState.JOINING) &&
    //   !hasNavigated.current
    // ) {
    //   hasNavigated.current = true;
    //   console.log("📱 Navigating to call screen (state)...");

    //   router.push("/incomingCall");

    // }

    const handleJoin = () => {
      if (!hasNavigated.current) {
        hasNavigated.current = true;
        console.log("📱 Navigating to call screen (state)...");
        router.push("/incomingCall");
      }
    };

    call.on("call.accepted", handleJoin);

    return () => {
      // call.off("call.session_started", handleJoined);
      call.off("call.accepted", handleJoin);
    };
  }, [call]);

  return null;
};

export default function ProtectedLayout() {
  const hasRequestedPermissions = useRef(false);

  useEffect(() => {
    // Request notification permissions once
    if (!hasRequestedPermissions.current) {
      requestNotificationPermissions();
      hasRequestedPermissions.current = true;
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === "ios") {
      const subscription = Notifications.addNotificationReceivedListener(
        (notification) => {
          if (isExpoNotificationStreamVideoEvent(notification)) {
            oniOSExpoNotificationEvent(notification);
          } else {
            // your other notifications (if any)
          }
        }
      );
      return () => {
        subscription.remove();
      };
    }
  }, []);

  return (
    <BottomSheetProvider>
      <VideoProvider>
        <CallProvider>
          <StatusBar style="dark" />

          {/* This handles incoming call UI overlay */}
          <IncomingCallHandler />

          {/* Main app navigation */}
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="edit-profile"
              options={{ animation: "slide_from_right" }}
            />
            <Stack.Screen
              name="call"
              options={{
                animation: "slide_from_bottom",
                presentation: "fullScreenModal",
              }}
            />
          </Stack>
        </CallProvider>
      </VideoProvider>
    </BottomSheetProvider>
  );
}
