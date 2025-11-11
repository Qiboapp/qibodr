import { useState, useEffect } from "react";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { useAuthStore } from "../zustand/authStore";
import { db } from "../../FirebaseConfig";
import { razorpayService } from "../utils/razorpayService";

export const useRazorpaySetup = () => {
  const [loading, setLoading] = useState(false);
  const [setupData, setSetupData] = useState({
    contactId: null,
    fundAccountId: null,
    isSetupComplete: false,
  });

  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (user?.uid) {
      checkExistingSetup();
    }
  }, [user?.uid]);

  const checkExistingSetup = async () => {
    try {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      const userData = userDoc.data();

      if (userData?.razorpaySetup) {
        const setup = userData.razorpaySetup;
        setSetupData({
          contactId: setup.contactId,
          fundAccountId: setup.fundAccountId,
          isSetupComplete: setup.contactId && setup.fundAccountId,
        });
      }
    } catch (error) {
      console.error("Error checking setup:", error);
    }
  };

  const createContact = async (contactData) => {
    setLoading(true);
    try {
      const result = await razorpayService.createContact(contactData);
      const contactId = result.data.id;

      // Save to Firestore
      await updateDoc(doc(db, "users", user.uid), {
        "razorpaySetup.contactId": contactId,
      });

      setSetupData((prev) => ({ ...prev, contactId }));
      return contactId;
    } catch (error) {
      console.error("Error creating contact:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const createFundAccount = async (bankData) => {
    setLoading(true);
    try {
      const result = await razorpayService.createFundAccount({
        ...bankData,
        contact_id: setupData.contactId,
      });
      const fundAccountId = result.data.id;

      // Save to Firestore
      await updateDoc(doc(db, "users", user.uid), {
        "razorpaySetup.fundAccountId": fundAccountId,
      });

      setSetupData((prev) => ({
        ...prev,
        fundAccountId,
        isSetupComplete: true,
      }));
      return fundAccountId;
    } catch (error) {
      console.error("Error creating fund account:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const createPayout = async (amount) => {
    setLoading(true);
    try {
      const result = await razorpayService.createPayout({
        fund_account_id: setupData.fundAccountId,
        amount: amount * 100, // convert to paise
      });
      return result.data;
    } catch (error) {
      console.error("Error creating payout:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    setupData,
    createContact,
    createFundAccount,
    createPayout,
    checkExistingSetup,
  };
};
