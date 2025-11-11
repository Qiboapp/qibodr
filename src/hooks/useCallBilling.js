import { useState, useRef, useEffect } from "react";
import { doc, updateDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { useWallet } from "./useWallet";
import { db } from "../../FirebaseConfig";

export const useCallBilling = (consultationId, callStartTime) => {
  const [totalAmountCharged, setTotalAmountCharged] = useState(0);
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const billingTimer = useRef(null);
  const { processWalletTransaction } = useWallet();

  const getConsultationData = async () => {
    if (!consultationId) return null;

    console.log("CONSULTATION ID====", consultationId);

    try {
      const consultationRef = doc(db, "consultations", consultationId);
      const consultationDoc = await getDoc(consultationRef);
      return consultationDoc.exists() ? consultationDoc.data() : null;
    } catch (error) {
      console.error("❌ Error getting consultation data:", error);
      return null;
    }
  };

  const startBillingTimer = async () => {
    if (!consultationId || !callStartTime) return;

    console.log("BILLING STARTED", consultationId, callStartTime);

    const consultation = await getConsultationData();
    if (!consultation) return;

    // Process minimum charge immediately
    await processWalletTransaction(consultation, 1, consultationId);

    billingTimer.current = setInterval(async () => {
      const minutesElapsed = Math.floor((Date.now() - callStartTime) / 60000);

      if (minutesElapsed > elapsedMinutes && minutesElapsed > 1) {
        setElapsedMinutes(minutesElapsed);
        const updatedConsultation = await getConsultationData();
        if (updatedConsultation) {
          await processWalletTransaction(
            updatedConsultation,
            minutesElapsed,
            consultationId
          );
        }
      }
    }, 60000);
  };

  const stopBillingTimer = () => {
    if (billingTimer.current) {
      clearInterval(billingTimer.current);
      billingTimer.current = null;
    }
  };

  useEffect(() => {
    return () => stopBillingTimer();
  }, []);

  return {
    totalAmountCharged,
    elapsedMinutes,
    startBillingTimer,
    stopBillingTimer,
  };
};
