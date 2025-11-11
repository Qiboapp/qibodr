import {
  CallingState,
  StreamCall,
  useCall,
  useCallStateHooks,
  useCalls,
  RingingCallContent,
} from "@stream-io/video-react-native-sdk";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useSegments } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  PermissionsAndroid,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CallProvider = ({ children }) => {
  const calls = useCalls();
  const call = calls?.[0];
  const { top } = useSafeAreaInsets();
  const segments = useSegments();
  const isOnCallScreen = segments[2] === "incomingCall";

  const state = call?.state?.callingState;

  // console.log("segments: ", segments);

  // Prevent multiple active call banners for the same call
  const shouldShowBanner =
    call &&
    !isOnCallScreen &&
    (state === CallingState.JOINED || state === CallingState.JOINING) &&
    state !== CallingState.IDLE &&
    state !== CallingState.OFFLINE;

  return (
    <>
      {children}
      {shouldShowBanner && (
        <Pressable
          onPress={() => router.push(`/incomingCall`)}
          className="absolute bg-green-500 mx-4 rounded-xl p-4 shadow-lg w-[90%]"
          style={{ top: top + 0 }}
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-white font-semibold">Active Call</Text>
              <Text className="text-green-100 text-sm">
                Tap to return • {call?.state?.custom?.name || "Doctor"}
              </Text>
            </View>
            <View className="w-3 h-3 bg-white rounded-full animate-pulse" />
          </View>
        </Pressable>
      )}
    </>
  );
};

export default CallProvider;
