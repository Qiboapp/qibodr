import 'react-native-gesture-handler';
import 'react-native-reanimated';
import { Slot, Stack } from "expo-router";
import "../../global.css";
import { BottomSheetProvider } from "../context/BottomSheetContext";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>

        <BottomSheetProvider>
          <Slot />
        </BottomSheetProvider>

    </GestureHandlerRootView>
  );
}
