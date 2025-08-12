import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { StreamChat } from 'stream-chat';

const api_key = "rdwcwbcckh4t"
const api_secret = "pe7yvwuasphpdactpcdm5vp6hftgjsyzf8kkwywmewxhcp8eatm5tf2py33dxd8m"

initializeApp();

// console.log("apikey: ", api_key)



const serverClient = StreamChat.getInstance(api_key, api_secret);

export const getStreamToken = onCall(async (request) => {
  // Verify user is authenticated
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'User must be authenticated');
  }
  
  const uid = request.auth.uid;
  
  try {
    // Get user data from Firestore if needed
    const db = getFirestore();
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    
    // Generate Stream token
    const streamToken = serverClient.createToken(uid);
    
    return {
      token: streamToken,
      userId: uid,
      userData: userData
    };
  } catch (error) {
    throw new HttpsError('internal', error.message);
  }
});