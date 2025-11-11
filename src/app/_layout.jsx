import "react-native-gesture-handler";
import "react-native-reanimated";
import { Slot, Stack } from "expo-router";
import "../../global.css";
import { BottomSheetProvider } from "../context/BottomSheetContext";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { Platform } from "react-native";
import { NotificationProvider } from "../context/NotificationContext";
import Toast, { BaseToast, ErrorToast } from "react-native-toast-message";

const toastConfig = {
  error: (props) => (
    <ErrorToast
      {...props}
      style={{
        borderLeftColor: "red",
        height: 70, // 🔥 Increase height
        paddingVertical: 15, // 🔥 Add more padding
      }}
      text1Style={{
        fontSize: 16, // 🔥 Bigger title
        fontWeight: "bold",
      }}
      text2Style={{
        fontSize: 12, // 🔥 Bigger message
      }}
    />
  ),
  success: (props) => (
    <BaseToast
      {...props}
      style={{
        borderLeftColor: "green",
        height: 70,
      }}
      text1Style={{
        fontSize: 16,
        fontWeight: "bold",
      }}
      text2Style={{
        fontSize: 12,
      }}
    />
  ),
};

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {Platform.OS === "android" ? (
        <StatusBar style="dark" />
      ) : (
        <StatusBar style="dark" />
      )}

      <Slot />
      <Toast config={toastConfig} />
    </GestureHandlerRootView>
  );
}
