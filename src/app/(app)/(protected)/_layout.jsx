import { Stack } from "expo-router";
import VideoProvider from "../../../context/VideoProvider";
import CallProvider from "../../../context/CallProvider";
import { Platform } from "react-native";
import { StatusBar } from "expo-status-bar";

import { PermissionsAndroid } from "react-native";
import { RingingCallContent, StreamCall, useCalls } from "@stream-io/video-react-native-sdk";
import { SafeAreaView } from "react-native-safe-area-context";

PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);

const RingingCalls = () => {
  // collect all ringing kind of calls managed by the SDK
  const calls = useCalls().filter((c) => c.ringing);
  // for simplicity, we only take the first one but
  // there could be multiple calls ringing at the same time
  const ringingCall = calls[0];
  if (!ringingCall) return null;
  return (
    <StreamCall call={ringingCall}>
      <SafeAreaView style={StyleSheet.absoluteFill}>
        <RingingCallContent />
      </SafeAreaView>
    </StreamCall>
  );
};


export default function ProtectedLayout() {
    return (
        <VideoProvider>
            <CallProvider>
                <StatusBar style="dark" backgroundColor="#fff" />
                <Stack screenOptions={{ headerShown: false }}>
                </Stack>
                <RingingCalls />
            </CallProvider>
        </VideoProvider>
    )
}