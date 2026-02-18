import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../../FirebaseConfig";

export const fetchUserProfile = async (userId) => {
  try {
    const patientRef = doc(db, "users", userId);
    const patientDoc = await getDoc(patientRef);
    return patientDoc.exists() ? patientDoc.data() : null;
  } catch (error) {
    console.error("❌ Error Fetching Users profile:", error);
    return;
  }
};

export const updateFreeFirstCallForUser = async (userId) => {
  try {
    const userRef = doc(db, "users", userId);
    const userDoc = await getDoc(userRef);

    if (userDoc?.exists()) {
      await updateDoc(userRef, {
        isFirstCallExhausted: true,
        updatedAt: serverTimestamp(),
      });
    }

    return;
  } catch (error) {
    console.error("❌ Error Updating Free Cacll:", error);
    return;
  }
};
