import {
    RingingCallContent,
    StreamCall,
    useCalls,
} from "@stream-io/video-react-native-sdk";
import { router } from "expo-router";
import { useEffect } from "react";

const CallScreen = () => {
    const calls = useCalls();
    const call = calls[0];

    useEffect(() => {
        if (!call) {
            if (router.canGoBack()) {
                router.back();
            } else {
                router.replace("/");
            }
        }
    }, [call]);

    if (!call) {
        return null; // Wait until navigation happens
    }

    return (
        <StreamCall call={call}>
            <RingingCallContent />
        </StreamCall>
    );
};

export default CallScreen;
