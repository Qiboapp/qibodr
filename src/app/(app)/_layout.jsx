import { Slot, Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useEffect, useState } from "react";
import { getAuth, onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../../../FirebaseConfig";
import { useAuthStore } from "../../zustand/authStore";

export default function appLayout() {
  const [isLoading, setIsLoading] = useState(true);
  const user = useAuthStore(state => state.user);
  const setUser = useAuthStore(state => state.setUser);

  useEffect(() => {
    // Listen to authentication state changes
    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      console.log("Auth state changed:", authUser);
      
      if (authUser) {
        try {
          // Fetch user document from Firestore
          const userDocRef = doc(db, "users", authUser.uid);
          const userDocSnap = await getDoc(userDocRef);
          
          if (userDocSnap.exists()) {
            // Get only necessary data from Firestore
            const firestoreUserData = userDocSnap.data();
            
            // Create clean user object with only essential data
            const cleanUserData = {
              uid: authUser.uid,
              email: authUser.email,
              emailVerified: authUser.emailVerified,
              name: firestoreUserData.name,
              gender: firestoreUserData.gender,
              role: firestoreUserData.role || 'user',
              createdAt: firestoreUserData.createdAt?.toDate?.() || firestoreUserData.createdAt,
            };
            
            setUser(cleanUserData);
            console.log("User data loaded:", cleanUserData);
          } else {
            console.log("No user document found in Firestore");
            // You might want to handle this case - maybe redirect to complete profile
            // Fallback with minimal auth data
            const cleanAuthUser = {
              uid: authUser.uid,
              email: authUser.email,
              emailVerified: authUser.emailVerified,
            };
            setUser(cleanAuthUser);
          }
        } catch (error) {
          console.error("Error fetching user document:", error);
          const cleanAuthUser = {
            uid: authUser.uid,
            email: authUser.email,
            emailVerified: authUser.emailVerified,
          };
          setUser(cleanAuthUser); // Fallback to minimal auth user
        }
      } else {
        // User is signed out
        setUser(null);
      }
      
      setIsLoading(false);
    });

    // Cleanup subscription on unmount
    return unsubscribe;
  }, [setUser]);


  console.log("user: ", user);

  if (isLoading) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: '#fff', 
        justifyContent: 'center', 
        alignItems: 'center' 
      }}>
        <ActivityIndicator size="large" color="#0066cc" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={user}>
        <Stack.Screen name="(protected)" />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
      </Stack.Protected>
    </Stack>
  );
}