import { onCall, HttpsError } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { StreamChat } from "stream-chat";
import * as functions from "firebase-functions";

const api_key = "rdwcwbcckh4t";
const api_secret =
  "pe7yvwuasphpdactpcdm5vp6hftgjsyzf8kkwywmewxhcp8eatm5tf2py33dxd8m";

// 🔑 Razorpay Keys (from functions:config:set)
// const RAZORPAY_KEY_ID = functions.config().razorpay.key_id;
// const RAZORPAY_KEY_SECRET = functions.config().razorpay.key_secret;

// console.log("RAZORPAY_KEY_ID", RAZORPAY_KEY_ID);

initializeApp();

const serverClient = StreamChat.getInstance(api_key, api_secret);

export const getStreamToken = onCall(async (request) => {
  // Verify user is authenticated
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User must be authenticated");
  }

  const uid = request.auth.uid;

  try {
    // Get user data from Firestore if needed
    const db = getFirestore();
    const userDoc = await db.collection("users").doc(uid).get();
    const userData = userDoc.data();

    // Generate Stream token
    const streamToken = serverClient.createToken(uid);

    return {
      token: streamToken,
      userId: uid,
      userData: userData,
    };
  } catch (error) {
    throw new HttpsError("internal", error.message);
  }
});

// ✅ Razorpay Payout Function
// export const createPayout = onCall(async (request) => {
//   if (!request.auth)
//     throw new HttpsError("unauthenticated", "User must be authenticated");

//   const { fund_account_id, amount } = request.data;

//   if (!fund_account_id || !amount) {
//     throw new HttpsError(
//       "invalid-argument",
//       "Missing fund_account_id or amount"
//     );
//   }

//   try {
//     const response = await fetch("https://api.razorpay.com/v1/payouts", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Authorization:
//           "Basic " +
//           Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString(
//             "base64"
//           ),
//       },
//       body: JSON.stringify({
//         account_number: "YOUR_RAZORPAYX_ACCOUNT_NUMBER", // get this from RazorpayX dashboard
//         fund_account_id,
//         amount, // in paise
//         currency: "INR",
//         mode: "IMPS", // or "NEFT"/"UPI"
//         purpose: "payout",
//         reference_id: `payout_${Date.now()}`,
//       }),
//     });

//     const result = await response.json();

//     if (!response.ok) {
//       throw new Error(result.error?.description || "Razorpay payout failed");
//     }

//     return result;
//   } catch (error) {
//     console.error(error);
//     throw new HttpsError("internal", error.message);
//   }
// });

// export const createRazorpayContact = onCall(async (request) => {
//   if (!request.auth)
//     throw new HttpsError("unauthenticated", "User must be authenticated");

//   const { name, email, phone } = request.data;
//   if (!name || !phone)
//     throw new HttpsError("invalid-argument", "Missing name or phone");

//   try {
//     const res = await fetch("https://api.razorpay.com/v1/contacts", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Authorization:
//           "Basic " +
//           Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString(
//             "base64"
//           ),
//       },
//       body: JSON.stringify({
//         name,
//         email,
//         contact: phone,
//         type: "vendor",
//         reference_id: request.auth.uid,
//       }),
//     });

//     const result = await res.json();
//     if (!res.ok)
//       throw new Error(result.error?.description || "Failed to create contact");

//     return result; // will contain contact_id
//   } catch (error) {
//     throw new HttpsError("internal", error.message);
//   }
// });

// export const createFundAccount = onCall(async (request) => {
//   if (!request.auth)
//     throw new HttpsError("unauthenticated", "User must be authenticated");

//   const { contact_id, name, ifsc, account_number } = request.data;
//   if (!contact_id || !ifsc || !account_number) {
//     throw new HttpsError("invalid-argument", "Missing bank account details");
//   }

//   try {
//     const res = await fetch("https://api.razorpay.com/v1/fund_accounts", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         Authorization:
//           "Basic " +
//           Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString(
//             "base64"
//           ),
//       },
//       body: JSON.stringify({
//         contact_id,
//         account_type: "bank_account",
//         bank_account: {
//           name,
//           ifsc,
//           account_number,
//         },
//       }),
//     });

//     const result = await res.json();
//     if (!res.ok)
//       throw new Error(
//         result.error?.description || "Failed to create fund account"
//       );

//     return result; // will contain fund_account_id
//   } catch (error) {
//     throw new HttpsError("internal", error.message);
//   }
// });
