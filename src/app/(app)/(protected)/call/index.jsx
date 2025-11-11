import {
  RingingCallContent,
  StreamCall,
  useCalls,
  CallContent,
  CallingState,
  useCall,
  useCallCallingState,
} from "@stream-io/video-react-native-sdk";
import { router } from "expo-router";
import { useEffect, useState, useRef, useCallback } from "react";
import { View, Text, Alert, StyleSheet } from "react-native";
import {
  doc,
  updateDoc,
  serverTimestamp,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
} from "firebase/firestore";
import { useAuthStore } from "../../../../zustand/authStore";
import { db } from "../../../../../FirebaseConfig";
import InCallManager from "react-native-incall-manager";
import { SafeAreaView } from "react-native-safe-area-context";

const CallScreen = () => {
  const calls = useCalls();
  const call = calls[0];
  const isCallCreatedByMe = call?.isCreatedByMe;
  const user = useAuthStore((state) => state.user);

  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [totalAmountCharged, setTotalAmountCharged] = useState(0);
  const [userBalance, setUserBalance] = useState(0);

  // Store these values persistently so they survive call end
  const [persistentConsultationId, setPersistentConsultationId] =
    useState(null);
  const [persistentPatientId, setPersistentPatientId] = useState(null);
  const [persistentDoctorId, setPersistentDoctorId] = useState(null);

  const callStartTimeRef = useRef(null);
  const callingState = call?.state?.callingState;

  // Get values from call state (when available) or use persistent values
  const consultationId =
    call?.state?.custom?.consultationId || persistentConsultationId;
  const patientId = call?.state?.custom?.patientId || persistentPatientId;
  const doctorId = call?.state?.custom?.doctorId || persistentDoctorId;

  // Track what operations have been completed to prevent duplicates
  const operationsCompleted = useRef({
    userStatusUpdated: false,
    consultationActivated: false,
    minimumChargeProcessed: false,
    billingTimerStarted: false,
    callTimerStarted: false,
  });

  // Refs for timers with unique identifiers
  const callTimer = useRef(null);
  const billingTimer = useRef(null);
  const operationLock = useRef(false); // Prevent concurrent operations

  // Store consultation data when call is available (RUNS ONLY ONCE)
  useEffect(() => {
    if (call && call.state?.custom && !persistentConsultationId) {
      const customData = call.state.custom;
      if (customData.consultationId) {
        setPersistentConsultationId(customData.consultationId);
      }
      if (customData.patientId) {
        setPersistentPatientId(customData.patientId);
      }
      if (customData.doctorId) {
        setPersistentDoctorId(customData.doctorId);
      }
    }
  }, [call]); // Removed dependencies that cause re-renders

  // Calculate user's wallet balance from transactions
  const calculateWalletBalance = useCallback(async (userId) => {
    try {
      let balance = 0;
      const patientRef = doc(db, "users", userId);
      const patientDoc = await getDoc(patientRef);
      if (patientDoc.exists()) {
        const patientData = patientDoc.data();
        balance = patientData?.walletBalance || 0;
      }
      return balance;
    } catch (error) {
      console.error("❌ Error calculating wallet balance:", error);
      return 0;
    }
  }, []);



  // Create wallet transaction
  const createWalletTransaction = useCallback(
    async (userId, type, amount, reason, referenceId) => {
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
        console.log(`✅ ${type} transaction created:`, transactionRef.id);
        return transactionRef.id;
      } catch (error) {
        console.error(`❌ Error creating ${type} transaction:`, error);
        throw error;
      }
    },
    []
  );

  // Process wallet transaction with lock to prevent duplicates
  const processWalletTransaction = useCallback(
    async (consultation, minutes) => {
      if (operationLock.current) return; // Prevent concurrent executions

      operationLock.current = true;
      try {
        const chargeAmount =
          minutes === 1
            ? consultation.minimumChargeAmount
            : consultation.perMinuteRate;

        console.log(
          `💰 Processing charge for minute ${minutes}: ₹${chargeAmount}`
        );

        // Check patient's current balance
        const currentBalance = await calculateWalletBalance(
          consultation.patientId
        );

        console.log("currentBalance: ", currentBalance);
        console.log("chargeAmount: ", chargeAmount);

        if (currentBalance < chargeAmount) {
          await call?.end();
          return;
        }

        // Create debit transaction for patient
        await createWalletTransaction(
          consultation.patientId,
          "debit",
          chargeAmount,
          `Consultation charge - Minute ${minutes}`,
          consultationId
        );

        // Create credit transaction for doctor
        await createWalletTransaction(
          consultation.doctorId,
          "credit",
          chargeAmount,
          `Consultation payment - Minute ${minutes}`,
          consultationId
        );

        // Update patient's wallet balance
        const patientRef = doc(db, "users", consultation.patientId);
        const patientDoc = await getDoc(patientRef);
        if (patientDoc.exists()) {
          const patientData = patientDoc.data();
          const newPatientBalance =
            (patientData.walletBalance || 0) - chargeAmount;
          await updateDoc(patientRef, {
            walletBalance: Math.max(newPatientBalance, 0),
            updatedAt: serverTimestamp(),
          });
          console.log(
            `✅ Patient wallet balance updated: ₹${newPatientBalance}`
          );
        }

        // Update doctor's wallet balance
        const doctorRef = doc(db, "users", consultation.doctorId);
        const doctorDoc = await getDoc(doctorRef);
        if (doctorDoc.exists()) {
          const doctorData = doctorDoc.data();
          const newDoctorBalance =
            (doctorData.walletBalance || 0) + chargeAmount;
          await updateDoc(doctorRef, {
            walletBalance: newDoctorBalance,
            updatedAt: serverTimestamp(),
          });
          console.log(`✅ Doctor wallet balance updated: ₹${newDoctorBalance}`);
        }

        // Update consultation with current charges
        const consultationRef = doc(db, "consultations", consultationId);
        await updateDoc(consultationRef, {
          totalAmountCharged:
            (consultation.totalAmountCharged || 0) + chargeAmount,
          durationMinutes: minutes,
          updatedAt: serverTimestamp(),
        });

        setTotalAmountCharged((prev) => prev + chargeAmount);

        // Update user balance display
        const newBalance = await calculateWalletBalance(consultation.patientId);
        setUserBalance(newBalance);

        console.log("✅ Wallet transaction completed successfully");
      } catch (error) {
        console.error("❌ Error processing wallet transaction:", error);
      } finally {
        operationLock.current = false;
      }
    },
    [calculateWalletBalance, createWalletTransaction, consultationId, call]
  );

  // Start billing timer (RUNS ONLY ONCE)
  const startBillingTimer = useCallback(async () => {
    if (!consultationId || operationsCompleted.current.billingTimerStarted) {
      return;
    }

    operationsCompleted.current.billingTimerStarted = true;
    console.log("billing time started");

    const consultation = await getConsultationData(consultationId);
    if (!consultation) return;

    // Get initial user balance
    const initialBalance = await calculateWalletBalance(consultation.patientId);
    setUserBalance(initialBalance);

    // Process minimum charge immediately when call starts
    if (!operationsCompleted.current.minimumChargeProcessed) {
      await processWalletTransaction(consultation, 1);
      operationsCompleted.current.minimumChargeProcessed = true;
    }

    // Set up per-minute billing after the first minute
    billingTimer.current = setInterval(async () => {
      if (callStartTimeRef.current) {
        const now = Date.now();
        const minutesElapsed = Math.floor(
          (now - callStartTimeRef.current) / (1000 * 60)
        );

        // Only charge for minutes beyond the first minute
        if (minutesElapsed > elapsedMinutes && minutesElapsed > 1) {
          setElapsedMinutes(minutesElapsed);
          const updatedConsultation = await getConsultationData(consultationId);
          if (updatedConsultation) {
            await processWalletTransaction(updatedConsultation, minutesElapsed);
          }
        }
      }
    }, 60000);
  }, [
    consultationId,
    getConsultationData,
    calculateWalletBalance,
    processWalletTransaction,
    elapsedMinutes,
  ]);

  // Stop billing timer
  const stopBillingTimer = useCallback(() => {
    if (billingTimer.current) {
      clearInterval(billingTimer.current);
      billingTimer.current = null;
      operationsCompleted.current.billingTimerStarted = false;
    }
  }, []);

  // Start call timer for tracking duration (RUNS ONLY ONCE)
  const startCallTimer = useCallback(() => {
    if (operationsCompleted.current.callTimerStarted) return;

    operationsCompleted.current.callTimerStarted = true;
    callStartTimeRef.current = Date.now();

    callTimer.current = setInterval(() => {
      const now = Date.now();
      const totalSeconds = Math.floor((now - callStartTimeRef.current) / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;

      setElapsedMinutes(minutes);
      setElapsedSeconds(seconds);
    }, 1000);
  }, []);

  // Stop call timer
  const stopCallTimer = useCallback(() => {
    if (callTimer.current) {
      clearInterval(callTimer.current);
      callTimer.current = null;
      operationsCompleted.current.callTimerStarted = false;
    }
  }, []);

  // Update user's call status in Firebase
  const updateUserCallStatus = useCallback(
    async (isOnCall) => {
      if (
        !user?.uid ||
        operationsCompleted.current.userStatusUpdated === isOnCall
      ) {
        return;
      }

      try {
        const userRef = doc(db, "users", user.uid);
        await updateDoc(userRef, {
          isOnCall: isOnCall,
          lastCallUpdate: serverTimestamp(),
        });

        operationsCompleted.current.userStatusUpdated = isOnCall;
        console.log("✅ User call status updated:", isOnCall);
      } catch (error) {
        console.error("❌ Error updating user call status:", error);
      }
    },
    [user?.uid]
  );

  // Update consultation status to active (RUNS ONLY ONCE)
  const activateConsultation = useCallback(async () => {
    if (!consultationId || operationsCompleted.current.consultationActivated) {
      return;
    }

    console.log("consultation Id IN activate Consultation:", consultationId);

    try {
      const consultationRef = doc(db, "consultations", consultationId);
      await updateDoc(consultationRef, {
        status: "active",
        startedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        callId: call?.id || "unknown",
      });

      operationsCompleted.current.consultationActivated = true;
      console.log("✅ Consultation activated:", consultationId);

      // Start billing when consultation becomes active
      startCallTimer();
      startBillingTimer();
      console.log("billing started");
    } catch (error) {
      console.error("❌ Error activating consultation:", error);
    }
  }, [consultationId, call?.id, startCallTimer, startBillingTimer]);

  // Handle call completion/end
  const handleCallEnd = useCallback(async () => {
    if (operationLock.current) return;

    operationLock.current = true;
    try {
      console.log("🛑 Handling call end...");
      console.log("Using persistent values:", {
        consultationId: persistentConsultationId,
        patientId: persistentPatientId,
        doctorId: persistentDoctorId,
        consultationActivated:
          operationsCompleted.current.consultationActivated,
      });

      // Stop timers
      stopCallTimer();
      stopBillingTimer();

      // Update user status
      await updateUserCallStatus(false);

      // Update consultation if it was activated
      if (
        operationsCompleted.current.consultationActivated &&
        persistentConsultationId
      ) {
        console.log(
          "📝 Updating consultation as completed:",
          persistentConsultationId
        );

        const consultationRef = doc(
          db,
          "consultations",
          persistentConsultationId
        );
        await updateDoc(consultationRef, {
          status: "completed",
          endedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          finalDurationMinutes: elapsedMinutes,
          finalAmountCharged: totalAmountCharged,
        });

        console.log("✅ Consultation marked as completed");
      }

      // Reset operation flags
      operationsCompleted.current = {
        userStatusUpdated: false,
        consultationActivated: false,
        minimumChargeProcessed: false,
        billingTimerStarted: false,
        callTimerStarted: false,
      };

      // Reset state
      callStartTimeRef.current = null;
      setElapsedMinutes(0);
      setElapsedSeconds(0);
      setTotalAmountCharged(0);
    } catch (error) {
      console.error("❌ Error handling call end:", error);
    } finally {
      operationLock.current = false;

      // Navigate back
      if (persistentConsultationId) {
        router.push({
          pathname: "/prescription",
          params: {
            consultationId: persistentConsultationId,
            patientId: persistentPatientId,
            doctorId: persistentDoctorId,
          },
        });
      } else {
        router.push("/");
      }

      // Clear persistent values after navigation
      setPersistentConsultationId(null);
      setPersistentPatientId(null);
      setPersistentDoctorId(null);
    }
  }, [
    persistentConsultationId,
    persistentPatientId,
    persistentDoctorId,
    stopCallTimer,
    stopBillingTimer,
    updateUserCallStatus,
    elapsedMinutes,
    totalAmountCharged,
  ]);

  const handleHangUp = useCallback(async () => {
    try {
      console.log("📞 Ending call for all participants...");
      await call?.endCall();
      await handleCallEnd();
    } catch (error) {
      console.error("❌ Error ending call:", error);
      try {
        await call?.leave();
        await handleCallEnd();
      } catch (fallbackError) {
        console.error("❌ Error leaving call:", fallbackError);
        await handleCallEnd();
      }
    }
  }, [call, handleCallEnd]);

  // MAIN EFFECT - Handle call state changes
  useEffect(() => {
    if (!call) {
      console.log("📞 Call ended, cleaning up...");
      handleCallEnd();
      return;
    }

    console.log("CALLING STATE IN LAYOUT:", callingState);

    // Handle different calling states
    const handleCallState = async () => {
      if (operationLock.current) return;

      try {
        if (callingState === CallingState.JOINED) {
          console.log("📱 Navigating to call screen...");
          await updateUserCallStatus(true);
          await activateConsultation();
        }
      } catch (error) {
        console.error("📱 Error handling call state:", error);
      }
    };

    const timer = setTimeout(handleCallState, 500);

    return () => {
      clearTimeout(timer);
    };
  }, [
    callingState,
    call,
    handleCallEnd,
    updateUserCallStatus,
    activateConsultation,
  ]);

  // Cleanup effect
  useEffect(() => {
    return () => {
      // Cleanup timers on component unmount
      stopCallTimer();
      stopBillingTimer();
    };
  }, [stopCallTimer, stopBillingTimer]);

  if (!call) {
    return (
      <View className="flex-1 bg-black justify-center items-center">
        <Text className="text-white text-lg">Ending call...</Text>
      </View>
    );
  }

  const formatTime = (minutes, seconds) => {
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const formattedSeconds = seconds.toString().padStart(2, "0");

    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, "0")}:${formattedSeconds}`;
    } else {
      return `${mins.toString().padStart(2, "0")}:${formattedSeconds}`;
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <StreamCall call={call}>
        <CallContent onHangupCallHandler={handleHangUp} />
        {/* Simple Time Display - Top Middle */}
        <View className="absolute top-12 left-0 right-0 items-center">
          <View className="bg-black bg-opacity-70 px-3 py-2 rounded-lg">
            <Text className="text-white text-sm font-medium">
              {formatTime(elapsedMinutes, elapsedSeconds)}
            </Text>
          </View>
        </View>
      </StreamCall>
    </SafeAreaView>
  );
};

export default CallScreen;
