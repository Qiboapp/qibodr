// utils/razorpayService.js
import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "../../FirebaseConfig";

const functions = getFunctions(app, "us-central1");

export const razorpayService = {
  createContact: httpsCallable(functions, "createRazorpayContact"),
  createFundAccount: httpsCallable(functions, "createFundAccount"),
  createPayout: httpsCallable(functions, "createPayout"),
};
