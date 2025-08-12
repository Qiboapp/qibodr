import 'react-native-gesture-handler';
import 'react-native-reanimated';
import { Slot, Stack } from "expo-router";
import "../../global.css";
import { BottomSheetProvider } from "../context/BottomSheetContext";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';


export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {Platform.OS === "android" ? <StatusBar style="dark" backgroundColor="#fff" /> : <StatusBar style="dark" />}
      <BottomSheetProvider>
        <Slot />
      </BottomSheetProvider>

    </GestureHandlerRootView>
  );
}
