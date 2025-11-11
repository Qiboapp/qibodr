import { useCallback } from "react";
import { db } from "../../FirebaseConfig";
import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";

export const useConsultation = () => {
  const getConsultationData = useCallback(async (consultationId) => {
    try {
      const consultationRef = doc(db, "consultations", consultationId);
      const consultationDoc = await getDoc(consultationRef);
      return consultationDoc.exists() ? consultationDoc.data() : null;
    } catch (error) {
      console.error("❌ Error getting consultation data:", error);
      return null;
    }
  }, []);

  const updateUserCallStatus = useCallback(async (userId, isOnCall) => {
    if (!userId) {
      return;
    }

    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, {
        isOnCall: isOnCall,
        lastCallUpdate: serverTimestamp(),
      });

      console.log("✅ User call status updated:", isOnCall);
    } catch (error) {
      console.error("❌ Error updating user call status:", error);
    }
  }, []);

  const updateConsulation = useCallback(
    async (consultationId, startedAt, totalDuration, totalAmountCharged) => {
      const consultationRef = doc(db, "consultations", consultationId);
      await updateDoc(consultationRef, {
        status: "completed",
        startedAt: startedAt,
        endedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        finalDurationMinutes: totalDuration,
        finalAmountCharged: totalAmountCharged,
      });

      console.log("✅ Consultation marked as completed");
    },
    []
  );

  return {
    getConsultationData,
    updateUserCallStatus,
    updateConsulation,
  };
};
