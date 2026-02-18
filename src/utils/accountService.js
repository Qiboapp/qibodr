import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "../../FirebaseConfig";

const functions = getFunctions(app, 'us-central1');
const deleteUserAccountFunction = httpsCallable(functions, 'deleteUserAccount');

/**
 * Delete the current user's account permanently
 * This will delete all user data including:
 * - User document from Firestore
 * - Firebase Auth account
 * - Profile photo from Storage
 * - Stream Chat user
 * - Anonymize consultations (keep for data integrity)
 * 
 * @returns {Promise<Object>} Result of the deletion operation
 * @throws {Error} If deletion fails
 */
export const deleteAccount = async () => {
  try {
    const result = await deleteUserAccountFunction();
    console.log("✅ Account deleted successfully:", result.data);
    return result.data;
  } catch (error) {
    console.error("❌ Error deleting account:", error);
    throw error;
  }
};
