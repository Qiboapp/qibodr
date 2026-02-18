import { onCall, HttpsError } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { StreamChat } from "stream-chat";
import * as functions from "firebase-functions";
import {getAuth} from "firebase-admin/auth"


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

// ✅ Delete User Account Function
export const deleteUserAccount = onCall(async (request) => {
  // Verify user is authenticated
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "User must be authenticated");
  }

  const uid = request.auth.uid;

  try {
    const db = getFirestore();

    console.log(`🗑️ Starting account deletion for user: ${uid}`);

    // 1. Get user data before deletion (for cleanup)
    const userDoc = await db.collection("users").doc(uid).get();
    if (!userDoc.exists) {
      throw new HttpsError("not-found", "User document not found");
    }
    const userData = userDoc.data();

    // 2. Delete/Anonymize consultations (keep for data integrity)
    // console.log(`📋 Anonymizing consultations for user: ${uid}`);
    // const consultationsRef = db.collection("consultations");
    // const consultationsQuery = consultationsRef.where("doctorId", "==", uid);
    // const consultationsSnapshot = await consultationsQuery.get();

    // const batch = db.batch();
    // consultationsSnapshot.forEach((doc) => {
    //   // Anonymize instead of delete to maintain patient records
    //   batch.update(doc.ref, {
    //     doctorId: null,
    //     doctorName: "[Deleted User]",
    //     doctorEmail: null,
    //     doctorPhone: null,
    //     doctorDeleted: true,
    //     doctorDeletedAt: admin.firestore.FieldValue.serverTimestamp(),
    //   });
    // });

    // if (!consultationsSnapshot.empty) {
    //   await batch.commit();
    //   console.log(`✅ Anonymized ${consultationsSnapshot.size} consultations`);
    // }

    // 3. Delete all documents from Storage (profile photo, license, hospital ID)
    try {
      console.log(`🖼️ Deleting all documents for user: ${uid}`);
      const bucket = admin.storage().bucket();
      
      // Delete all files in the doctors/{uid}/ folder
      const [files] = await bucket.getFiles({
        prefix: `doctors/${uid}/`,
      });

      if (files.length > 0) {
        console.log(`Found ${files.length} files to delete`);
        await Promise.all(files.map((file) => file.delete()));
        console.log(`✅ Deleted ${files.length} files from Storage`);
      } else {
        console.log(`No files found in doctors/${uid}/`);
      }
    } catch (storageError) {
      console.warn(`⚠️ Could not delete storage files: ${storageError.message}`);
      // Continue with deletion even if storage deletion fails
    }

    // 4. Delete Stream Chat user
    try {
      console.log(`💬 Deleting Stream Chat user: ${uid}`);
      await serverClient.deleteUser(uid, {
        mark_messages_deleted: true,
        hard_delete: true,
      });
      console.log(`✅ Stream Chat user deleted`);
    } catch (streamError) {
      console.warn(`⚠️ Could not delete Stream user: ${streamError.message}`);
      // Continue with deletion even if Stream deletion fails
    }

    // 5. Delete user document from Firestore
    console.log(`📄 Deleting user document: ${uid}`);
    await db.collection("users").doc(uid).delete();
    console.log(`✅ User document deleted`);

    // 6. Delete Firebase Auth account
    console.log(`🔐 Deleting Firebase Auth account: ${uid}`);
    await getAuth().deleteUser(uid);
    console.log(`✅ Firebase Auth account deleted`);

    console.log(`🎉 Account deletion completed successfully for user: ${uid}`);

    return {
      success: true,
      message: "Account deleted successfully",
      deletedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error(`❌ Error deleting account for user ${uid}:`, error);
    throw new HttpsError("internal", `Failed to delete account: ${error.message}`);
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
