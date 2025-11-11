import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { NotificationProvider } from "../../../context/NotificationContext";
import * as Notifications from "expo-notifications";
import BottomSheetProvider from "../../../context/BottomSheetContext";


Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function NurseProtectedLayout() {
  return (
    <NotificationProvider>
      <BottomSheetProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      </BottomSheetProvider>
    </NotificationProvider>
  );
}
