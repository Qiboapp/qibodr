import 'react-native-gesture-handler';
import 'react-native-reanimated';
import { Slot, Stack } from "expo-router";
import "../../global.css";
import { BottomSheetProvider } from "../context/BottomSheetContext";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from 'expo-status-bar';


export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" backgroundColor='#fff'  />
        <BottomSheetProvider>
          <Slot />
        </BottomSheetProvider>

    </GestureHandlerRootView>
  );
}
