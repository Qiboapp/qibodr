import {
  doc,
  updateDoc,
  serverTimestamp,
  getDoc,
  addDoc,
  collection,
} from "firebase/firestore";
import { db } from "../../FirebaseConfig";
import { useConsultation } from "./useConsultation";
import { useCallback } from "react";

export const useWallet = () => {
  const { updateConsulation } = useConsultation();

  const calculateWalletBalance = async (userId) => {
    try {
      const patientRef = doc(db, "users", userId);
      const patientDoc = await getDoc(patientRef);
      return patientDoc.exists() ? patientDoc.data()?.walletBalance || 0 : 0;
    } catch (error) {
      console.error("❌ Error calculating wallet balance:", error);
      return 0;
    }
  };

  const createWalletTransaction = async (
    userId,
    type,
    amount,
    reason,
    referenceId
  ) => {
    try {
      const transactionData = {
        userId,
        type,
        amount,
        reason,
        referenceId,
        paymentMethod: "wallet",
        status: "completed",
        timestamp: serverTimestamp(),
      };

      const transactionRef = await addDoc(
        collection(db, "walletTransactions"),
        transactionData
      );

      console.log("AMOUNT TRANSFFERED: ", amount);

      return transactionRef.id;
    } catch (error) {
      console.error(`❌ Error creating ${type} transaction:`, error);
      throw error;
    }
  };

  const processWalletTransaction = async (
    consultation,
    durationInSeconds,
    consultationId,
    startedAt,
    endedAt
  ) => {
    try {
      // Convert seconds → minutes, round UP
      const minutes = Math.ceil(durationInSeconds / 60);
      const maxAmount = 10 * consultation.perMinuteRate;

      // Always charge at least the minimum charge
      const chargeAmount =
        durationInSeconds <= 60
          ? consultation.minimumChargeAmount
          : Math.min(minutes * consultation.perMinuteRate, maxAmount);

      const currentBalance = await calculateWalletBalance(
        consultation.patientId
      );

      console.log("PROCESSING WALLET");

      if (currentBalance < chargeAmount) {
        console.log("LOW BALANCE", currentBalance);
        return { success: false, error: "Insufficient balance" };
      }

      console.log("HERE");

      // Process debit for patient
      await createWalletTransaction(
        consultation.patientId,
        "debit",
        chargeAmount,
        `Consultation charge - ${minutes} minute(s)`,
        consultationId
      );

      // Process credit for doctor
      await createWalletTransaction(
        consultation.doctorId,
        "credit",
        chargeAmount,
        `Consultation payment - ${minutes} minute(s)`,
        consultationId
      );

      // Update balances
      const patientAmount = await updateUserBalance(
        consultation.patientId,
        -chargeAmount
      );
      console.log("PATIENT AMOUNT: ", patientAmount);

      const doctorAmount = await updateUserBalance(
        consultation.doctorId,
        chargeAmount
      );
      console.log("DOCTOR AMOUNT: ", doctorAmount);

      await updateConsulation(consultationId, startedAt, minutes, chargeAmount);

      return { success: true, amount: chargeAmount };
    } catch (error) {
      console.error("❌ Error processing wallet transaction:", error);
      return { success: false, error };
    }
  };

  const updateUserBalance = async (userId, amountChange) => {
    try {
      const userRef = doc(db, "users", userId);
      const userDoc = await getDoc(userRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        const newBalance = Math.max(
          (userData.walletBalance || 0) + amountChange,
          0
        );

        await updateDoc(userRef, {
          consultationCount: userData?.consultationCount
            ? userData?.consultationCount + 1
            : 1,
          walletBalance: newBalance,
          updatedAt: serverTimestamp(),
        });

        return newBalance;
      }
    } catch (error) {
      console.error("❌ Error updating user balance:", error);
      throw error;
    }
  };

  return {
    calculateWalletBalance,
    processWalletTransaction,
    updateUserBalance,
  };
};
