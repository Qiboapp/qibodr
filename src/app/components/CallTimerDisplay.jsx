import React, { useEffect, useState, useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useCall, useCallStateHooks } from "@stream-io/video-react-bindings";
import { fetchUserProfile } from "../../utils/fetchUserProfile";

const formatTime = (seconds) => {
  const date = new Date(0);
  date.setSeconds(seconds);
  const format = date.toISOString();
  const hours = format.substring(11, 13);
  const minutes = format.substring(14, 16);
  const seconds_str = format.substring(17, 19);
  return `${hours !== "00" ? hours + ":" : ""}${minutes}:${seconds_str}`;
};

const CallDurationBadge = ({ patientId }) => {
  const [elapsed, setElapsed] = useState("00:00");
  const [isFree, setIsFree] = useState(false);
  const call = useCall();
  const { useCallSession } = useCallStateHooks();
  const session = useCallSession();
  const startedAt = session?.started_at;

  const startedAtDate = useMemo(() => {
    if (!startedAt) {
      return Date.now();
    }
    const date = new Date(startedAt).getTime();
    return isNaN(date) ? Date.now() : date;
  }, [startedAt]);

  useEffect(() => {
    const isFreeCall = async () => {
      const patientProfile = await fetchUserProfile(patientId);
      const free = !patientProfile?.isFirstCallExhausted;
      setIsFree(free);
    };

    isFreeCall();
  }, [patientId]);

  useEffect(() => {
    const AUTO_END_TIME = isFree ? 300 : 600;

    const initialElapsedSeconds = Math.max(
      0,
      (Date.now() - startedAtDate) / 1000
    );

    setElapsed(formatTime(initialElapsedSeconds));

    const interval = setInterval(() => {
      const elapsedSeconds = (Date.now() - startedAtDate) / 1000;
      setElapsed(formatTime(elapsedSeconds));

      // 🚨 Auto end call after 10 minutes
      if (elapsedSeconds >= AUTO_END_TIME) {
        clearInterval(interval); // stop timer
        console.log("⏱️ Call reached 10 minutes. Ending call...");
        call?.endCall(); // <- Stream SDK call end
        // OR session?.call?.endCall() if you want to terminate for everyone
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [startedAtDate, isFree, call]);

  return (
    <View style={styles.container}>
      {/* <CallDuration
        color={theme.colors.iconAlertSuccess}
        size={theme.variants.iconSizes.md}
      /> */}
      <Text style={styles.text}>{elapsed}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  text: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    fontVariant: ["tabular-nums"], // Ensures monospaced numbers
  },
});

export default CallDurationBadge;
