import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "../../FirebaseConfig";

const functions = getFunctions(app, 'us-central1');
const getStreamToken = httpsCallable(functions, 'getStreamToken');

export const getStreamVideoToken = async () => {
  try {
    const result = await getStreamToken();
    // console.log("result: ". result?.data);
    return result.data;
  } catch (error) {
    console.log("error: ", error);
  }
}