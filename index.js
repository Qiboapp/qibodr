import "expo-router/entry";
import { setPushConfig } from "./src/utils/setPushConfig";
import { setNotifeeListeners } from "./src/utils/setNotifeeListeners";
import { setPushMessageListeners } from "./src/utils/setPushMessageHandlers";
import { setFirebaseListeners } from "./src/utils/setFirebaseListeners.android";

setPushConfig(); // Set push config
setFirebaseListeners(); // Set the firebase listeners
// setNotifeeListeners();
// setPushMessageListeners();
