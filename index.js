import "expo-router/entry";
import { setPushConfig } from "src/utils/setPushConfig";
import { setFirebaseListeners } from "src/utils/setFirebaseListeners";

// Initialize configurations immediately after expo-router entry
setPushConfig(); // Set push config
setFirebaseListeners(); 