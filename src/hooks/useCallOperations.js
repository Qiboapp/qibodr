import { useRef } from "react";

export const useCallOperations = () => {
  const operationsCompleted = useRef({
    callStarted: false,
    userStatusUpdated: false,
    consultationActivated: false,
  });

  const updateOperationState = (operation, completed) => {
    operationsCompleted.current[operation] = completed;
  };

  const resetOperations = () => {
    operationsCompleted.current = {
      callStarted: false,
      userStatusUpdated: false,
      consultationActivated: false,
    };
  };

  return {
    operationsCompleted: operationsCompleted.current,
    updateOperationState,
    resetOperations,
  };
};
