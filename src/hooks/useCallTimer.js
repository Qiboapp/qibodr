import { useState, useRef, useEffect } from "react";

export const useCallTimer = (callStartTime) => {
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timer = useRef(null);

  const startTimer = () => {
    if (!callStartTime) return;

    console.log("STARTED TIMER");

    timer.current = setInterval(() => {
      const totalSeconds = Math.floor((Date.now() - callStartTime) / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;

      setElapsedMinutes(minutes);
      setElapsedSeconds(seconds);
    }, 1000);
  };

  const stopTimer = () => {
    if (timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
  };

  const formatTime = () => {
    const hrs = Math.floor(elapsedMinutes / 60);
    const mins = elapsedMinutes % 60;
    const formattedSeconds = elapsedSeconds.toString().padStart(2, "0");

    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, "0")}:${formattedSeconds}`;
    }
    return `${mins.toString().padStart(2, "0")}:${formattedSeconds}`;
  };

  useEffect(() => {
    return () => stopTimer();
  }, []);

  return {
    elapsedMinutes,
    elapsedSeconds,
    formatTime,
    startTimer,
    stopTimer,
  };
};
