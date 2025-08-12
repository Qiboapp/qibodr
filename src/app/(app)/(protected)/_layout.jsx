import { Stack } from "expo-router";
import VideoProvider from "../../../context/VideoProvider";
import CallProvider from "../../../context/CallProvider";

export default function ProtectedLayout() {
    return (
        <VideoProvider>
            <CallProvider>
                <Stack screenOptions={{ headerShown: false }}>
                </Stack>
            </CallProvider>
        </VideoProvider>
    )
}