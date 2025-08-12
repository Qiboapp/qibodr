import { useCalls } from '@stream-io/video-react-native-sdk';
import { router, usePathname, useSegments } from 'expo-router';
import React, { useEffect } from 'react';
import { Alert, Pressable, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const CallProvider = ({ children }) => {
    const calls = useCalls();
    const call = calls[0];
    const { top } = useSafeAreaInsets();
    // const pathname = usePathname();
    // console.log("pathname: ", pathname);
    const segments = useSegments();
    // console.log("segments: ", segments);
    const isOnCallScreen = segments[2] === 'call';

    useEffect(() => {
        if (!call) {
            console.warn("CALL LEFTU");
            return;
        }

        if(!isOnCallScreen && call.state.callingState === "ringing") {
            router.push("/call")
        }

        console.warn("THERE IS AN ACTIVE CALL WITH ID: ", call.id);
        Alert.alert("INCOMING CALL");
    }, [call, isOnCallScreen]);

    // const isOnCallScreen = pathname.startsWith(`/call/`);

    return (
        <>
            {children}
            {call && !isOnCallScreen &&  (
                <Pressable
                    onPress={() => router.push(`/call`)}
                    style={{
                        position: 'absolute',
                        backgroundColor: 'lightgreen',
                        top: top + 20,
                        padding: 10,
                        left: 10,
                        right: 10
                    }}
                >
                    <Text>Active Call : {call?.id}</Text>
                </Pressable>
            )}
        </>
    );
};

export default CallProvider;
