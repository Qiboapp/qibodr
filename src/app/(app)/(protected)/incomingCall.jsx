import {
  CallContent,
  CallingState,
  ParticipantView,
  StreamCall,
  useCall,
  useCalls,
  useCallStateHooks,
} from "@stream-io/video-react-native-sdk";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  TouchableWithoutFeedback,
  View,
  Animated,
  StyleSheet,
  TouchableOpacity,
  Text,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import CallDurationBadge from "../../components/CallTimerDisplay";
import { useWallet } from "../../../hooks/useWallet";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../../../FirebaseConfig";
import { useConsultation } from "../../../hooks/useConsultation";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import {
  fetchUserProfile,
  updateFreeFirstCallForUser,
} from "../../../utils/fetchUserProfile";

const CustomCallLayout = ({ onHangupCallHandler }) => {
  const call = useCall();
  const { useParticipants, useMicrophoneState, useCameraState } =
    useCallStateHooks();
  const participants = useParticipants();

  const patientId = call?.state?.custom?.patientId;

  const { isMute: isMicroPhoneMute } = useMicrophoneState();
  const { isMute: isCameraMute } = useCameraState();

  // State for controlling visibility
  const [controlsVisible, setControlsVisible] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const hideTimeoutRef = useRef(null);

  // First participant is typically the remote user, second is local user
  const [firstParticipant, secondParticipant] = participants;

  // Auto-hide controls after 3 seconds
  const startHideTimer = () => {
    // Clear existing timer
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }

    // Set new timer
    hideTimeoutRef.current = setTimeout(() => {
      hideControls();
    }, 3000); // 3 seconds
  };

  // Show controls with animation
  const showControls = () => {
    setControlsVisible(true);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
    startHideTimer();
  };

  // Hide controls with animation
  const hideControls = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setControlsVisible(false);
    });
  };

  // Handle screen tap
  const handleScreenTap = () => {
    if (controlsVisible) {
      // If controls are visible, restart the hide timer
      hideControls();
    } else {
      // If controls are hidden, show them
      showControls();
    }
  };

  // Start hide timer on mount
  useEffect(() => {
    startHideTimer();

    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  // Handler functions for call controls
  const toggleAudio = async () => {
    await call.microphone.toggle();
    startHideTimer(); // Restart timer after action
  };

  const toggleVideo = async () => {
    await call.camera.toggle();
    startHideTimer();
  };

  const flipCamera = async () => {
    await call.camera.flip();
    startHideTimer();
  };

  const handleHangup = () => {
    // Clear timer before hanging up
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }
    onHangupCallHandler();
  };

  return (
    <TouchableWithoutFeedback onPress={handleScreenTap}>
      <View style={styles.container}>
        {/* Top Half - Remote Participant */}
        <View style={styles.topHalf}>
          {firstParticipant ? (
            <ParticipantView
              participant={firstParticipant}
              style={styles.participantView}
            />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderText}>
                Waiting for participant...
              </Text>
            </View>
          )}
        </View>

        {/* Bottom Half - Local Participant (You) */}
        <View style={styles.bottomHalf}>
          {secondParticipant ? (
            <ParticipantView
              participant={secondParticipant}
              style={styles.participantView}
            />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderText}>You</Text>
            </View>
          )}
        </View>

        {firstParticipant ? (
          <View
            style={{
              position: "absolute",
              zIndex: 30,
              top: 10,
              display: "flex",
              flexDirection: "row",
              justifyContent: "center",
              width: "100%",
            }}
          >
            <View>
              <CallDurationBadge patientId={patientId} />
            </View>
          </View>
        ) : null}

        {/* Enhanced Controls with fade animation */}
        {controlsVisible && (
          <Animated.View
            style={[styles.controlsContainer, { opacity: fadeAnim }]}
            pointerEvents={controlsVisible ? "auto" : "none"}
          >
            <View style={styles.controlsBackground}>
              {/* Mute Button */}
              <TouchableOpacity
                style={styles.controlButton}
                onPress={toggleAudio}
              >
                <View
                  style={[
                    styles.buttonIconContainer,
                    isMicroPhoneMute && styles.buttonIconContainerMuted,
                  ]}
                >
                  <Ionicons
                    name={isMicroPhoneMute ? "mic-off" : "mic"}
                    size={24}
                    color="white"
                  />
                </View>
                <Text style={styles.buttonLabel}>
                  {isMicroPhoneMute ? "Unmute" : "Mute"}
                </Text>
              </TouchableOpacity>

              {/* Video Toggle Button */}
              <TouchableOpacity
                style={styles.controlButton}
                onPress={toggleVideo}
              >
                <View
                  style={[
                    styles.buttonIconContainer,
                    isCameraMute && styles.buttonIconContainerMuted,
                  ]}
                >
                  <FontAwesome6
                    name={isCameraMute ? "video-slash" : "video"}
                    size={24}
                    color="white"
                  />
                </View>
                <Text style={styles.buttonLabel}>Video</Text>
              </TouchableOpacity>

              {/* Flip Camera Button */}
              <TouchableOpacity
                style={styles.controlButton}
                onPress={flipCamera}
                disabled={isCameraMute}
              >
                <View
                  style={[
                    styles.buttonIconContainer,
                    isCameraMute && styles.buttonIconContainerDisabled,
                  ]}
                >
                  <Ionicons
                    name="camera-reverse"
                    size={24}
                    color={isCameraMute ? "#666" : "white"}
                  />
                </View>
                <Text
                  style={[
                    styles.buttonLabel,
                    isCameraMute && styles.buttonLabelDisabled,
                  ]}
                >
                  Flip
                </Text>
              </TouchableOpacity>

              {/* Hangup Button - Red and larger */}
              <TouchableOpacity
                style={[styles.controlButton, styles.hangupButton]}
                onPress={handleHangup}
              >
                <View
                  style={[
                    styles.buttonIconContainer,
                    styles.hangupIconContainer,
                  ]}
                >
                  <Ionicons name="call" size={24} color="white" />
                </View>
                <Text style={styles.buttonLabel}>End</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}
      </View>
    </TouchableWithoutFeedback>
  );
};

const CallInner = () => {
  const call = useCall(); // must be inside <StreamCall>
  const { useCallSession } = useCallStateHooks();
  const session = useCallSession();
  const { processWalletTransaction } = useWallet();
  const { getConsultationData, updateUserCallStatus, updateConsulation } =
    useConsultation();

  const consultationId = call?.state?.custom?.consultationId;
  const patientId = call?.state?.custom?.patientId;
  const doctorId = call?.state?.custom?.doctorId;

  // Hang up handler
  const handleHangUp = useCallback(async () => {
    if (!call) return;

    try {
      await call.endCall();
    } catch (error) {
      console.error("Error ending call:", error);
      try {
        await call.leave();
      } catch (fallbackError) {
        console.error("Error leaving call:", fallbackError);
      }
    }

    // router.replace("/");
  }, [call]);

  // Calculate call duration on session end
  useEffect(() => {
    if (!call) return;

    // When the local user joins a call
    const handleJoined = async (e) => {
      // console.log(
      //   "event when joining",
      //   JSON.stringify(e.call.session, null, 2)
      // );
      try {
        await updateUserCallStatus(doctorId, true);
      } catch (err) {
        console.error("❌ Failed to update user call status on join:", err);
      }
    };

    const handleCallEnded = async (e) => {
      // console.log("EVENT:", JSON.stringify(e.call.session, null, 2));
      try {
        // ✅ Update call status quickly (optional: make this fire-and-forget too)
        updateUserCallStatus(doctorId, false).catch((err) =>
          console.error("❌ Failed to update user status:", err)
        );

        if (e?.call?.session?.participants_count_by_role?.call_member < 2) {
          router.replace("/");
          return;
        }

        //IF FREE CALL , NO PRESCRIPTION + NO MONEY
        const pateintProfile = await fetchUserProfile(patientId);

        // console.log("IS EXHAUSTED:", pateintProfile?.isFirstCallExhausted);

        if (!pateintProfile?.isFirstCallExhausted) {
          await updateFreeFirstCallForUser(patientId);

          router.replace({
            pathname: "/",
            params: {
              freeCall: "freeCall",
            },
          });

          return;
        }

        // ✅ Navigate immediately — user sees next screen fast
        router.replace({
          pathname: "/prescription",
          params: {
            consultationId,
            patientId,
            doctorId,
          },
        });

        // ✅ Background processing (non-blocking)
        (async () => {
          try {
            const start = new Date(session?.started_at).getTime();
            const end = session?.ended_at
              ? new Date(session.ended_at).getTime()
              : Date.now();
            const durationSec = Math.floor((end - start) / 1000);

            // console.log("DURATION:", durationSec);

            const consultation = await getConsultationData(consultationId);
            if (consultation) {
              const res = await processWalletTransaction(
                consultation,
                durationSec,
                consultationId,
                start,
                end
              );
              console.log("💰 Wallet transaction result:", res);
            }
          } catch (err) {
            console.error("❌ Error in background wallet processing:", err);
          }
        })();
      } catch (err) {
        console.error("❌ Error in handleCallEnded:", err);
      }
    };

    call.on("call.session_started", handleJoined);
    call.on("call.session_ended", handleCallEnded);

    return () => {
      call.off("call.session_started", handleJoined);
      call.off("call.session_ended", handleCallEnded);
    };
  }, [session]);

  return (
    <>
      {/* <CallContent onHangupCallHandler={handleHangUp} />
      <View className="absolute top-12 left-0 right-0 items-center">
        <CallDurationBadge />
      </View> */}
      <CustomCallLayout onHangupCallHandler={handleHangUp} />
    </>
  );
};

const CallScreen = () => {
  const calls = useCalls();
  const call = calls?.[0];

  if (!call) {
    return (
      <SafeAreaView
        style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
      >
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <StreamCall call={call}>
        <CallInner />
      </StreamCall>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  topHalf: {
    flex: 1,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  bottomHalf: {
    flex: 1,
  },
  participantView: {
    flex: 1,
  },
  placeholder: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    color: "#888",
    fontSize: 16,
  },
  controlsContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  controlsBackground: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 15,
    marginHorizontal: 0,
  },
  controlButton: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 60,
  },
  buttonIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 5,
  },
  buttonIconContainerMuted: {
    backgroundColor: "rgba(255, 59, 48, 0.3)",
  },
  buttonIconContainerDisabled: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  hangupButton: {
    // Hangup button is slightly larger
  },
  hangupIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#ff3b30",
  },
  buttonLabel: {
    color: "white",
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  buttonLabelDisabled: {
    color: "#666",
  },
});

export default CallScreen;
