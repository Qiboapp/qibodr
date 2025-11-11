import { doc, updateDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { db } from "../../FirebaseConfig";

export const FirebaseService = {
  async updateUserCallStatus(userId, isOnCall) {
    if (!userId) return;

    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, {
        isOnCall: isOnCall,
        lastCallUpdate: serverTimestamp(),
      });
    } catch (error) {
      console.error("❌ Error updating user call status:", error);
      throw error;
    }
  },

  async activateConsultation(consultationId, callId) {
    if (!consultationId) return;

    try {
      const consultationRef = doc(db, "consultations", consultationId);
      await updateDoc(consultationRef, {
        status: "active",
        startedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        callId: callId || "unknown",
      });
    } catch (error) {
      console.error("❌ Error activating consultation:", error);
      throw error;
    }
  },

  async completeConsultation(consultationId, duration, amount) {
    if (!consultationId) return;

    try {
      const consultationRef = doc(db, "consultations", consultationId);
      await updateDoc(consultationRef, {
        status: "completed",
        endedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        finalDurationMinutes: duration,
        finalAmountCharged: amount,
      });
    } catch (error) {
      console.error("❌ Error completing consultation:", error);
      throw error;
    }
  },
};
