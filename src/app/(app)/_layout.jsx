import { Stack } from "expo-router";
import { ActivityIndicator, Alert, View } from "react-native";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../../../FirebaseConfig";
import { useAuthStore } from "../../zustand/authStore";

const checkProfileComplete = (userData) => {
  if (!userData?.role) return false;
  if (userData.role === "doctor" || userData.role === "nurse") {
    return userData.isProfileComplete;
  }
  return false;
};

export default function AppLayout() {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const setLoading = useAuthStore((state) => state.setLoading);
  const isLoading = useAuthStore((state) => state.isLoading);
  const removeUser = useAuthStore(state => state.removeUser);

  const [authChecked, setAuthChecked] = useState(false);

  const profileComplete = checkProfileComplete(user);

  // console.log("USER:", user);

  // console.log("USER FIRST", user?.bankDetails);

  useEffect(() => {
    // if we already have a persisted user, skip showing loader
    if (user && !authChecked) {
      // console.log("USER FIRST", user);
      setLoading(false); // ✅ prevent initial spinner
    }

    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      if (authUser && authUser.emailVerified) {
        try {
          const userDocRef = doc(db, "users", authUser.uid);
          const userDocSnap = await getDoc(userDocRef);

          if (userDocSnap.exists()) {
            const firestoreUserData = userDocSnap.data();
            const cleanUserData = {
              uid: authUser.uid,
              email: authUser.email,
              emailVerified: authUser.emailVerified,
              ...firestoreUserData,
            };

            if (firestoreUserData?.role === "user") {
              setUser(null);
              auth.signOut();
              Alert.alert("Error", "YOU ARE ALREADY A USER");
            } else {
              // console.log("CLEANED DATA:", cleanUserData);
              setUser(cleanUserData);
            }
          } else {
            setUser({
              uid: authUser.uid,
              email: authUser.email,
              emailVerified: authUser.emailVerified,
            });
          }
        } catch (error) {
          console.error("Error fetching user document:", error);
          setUser({
            uid: authUser.uid,
            email: authUser.email,
            emailVerified: authUser.emailVerified,
          });
        }
      } else {
        setUser(null);
      }
      setAuthChecked(true);
    });

    return unsubscribe;
  }, [user]);

  // console.log("User:", user);

  const getProfileRoute = () => {
    if (user?.role === "doctor") return "complete-profile";
    if (user?.role === "nurse") return "complete-nurse-profile";
    return "complete-profile";
  };

  if (isLoading && !authChecked) {
    // only show loader during very first auth check
    return (
      <View className="flex-1 justify-center items-center bg-white">
        <ActivityIndicator size="large" color="#0066cc" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="index" />
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="sign-up" />
      </Stack.Protected>

      <Stack.Protected guard={user && user?.isDisabled === true}>
        <Stack.Screen name="account-disabled" />
      </Stack.Protected>

      <Stack.Protected guard={user && !profileComplete}>
        <Stack.Screen name={getProfileRoute()} />
      </Stack.Protected>

      <Stack.Protected
        guard={user && profileComplete && user?.role === "doctor"}
      >
        <Stack.Screen name="(protected)" />
      </Stack.Protected>

      <Stack.Protected
        guard={user && profileComplete && user?.role === "nurse"}
      >
        <Stack.Screen name="(nurseProtected)" />
      </Stack.Protected>
    </Stack>
  );
}
