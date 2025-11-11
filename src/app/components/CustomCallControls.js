import React, { useState } from 'react';
import { View, TouchableOpacity, Text, StyleSheet, Dimensions } from 'react-native';
import { useCall, useCallStateHooks } from '@stream-io/video-react-native-sdk';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const CustomCallControls = ({ onEndCall }) => {
    const call = useCall();
    const insets = useSafeAreaInsets();
    const { useMicrophoneState, useCameraState, useLocalParticipant } = useCallStateHooks();
    const { isMute } = useMicrophoneState();
    const { camera, isMute: isCameraMute } = useCameraState();
    const [isSpeakerOn, setIsSpeakerOn] = useState(false);
    const { status } = useMicrophoneState();


    const toggleMicrophone = async () => {
        try {
            console.log('Toggling microphone...');
            await call?.microphone?.toggle();
        } catch (error) {
            console.error('Error toggling microphone:', error);
        }
    };

    const toggleCamera = async () => {
        try {
            console.log('Toggling camera...');
            await camera?.toggle();
        } catch (error) {
            console.error('Error toggling camera:', error);
        }
    };

    const toggleSpeaker = () => {
        console.log('Toggling speaker...');
        // This would require additional setup for speaker routing
        // For now, just toggle the state
        setIsSpeakerOn(!isSpeakerOn);
    };

    const handleEndCall = async () => {
        try {
            console.log('Ending call...');
            await call?.leave();
            onEndCall?.();
        } catch (error) {
            console.error('Error ending call:', error);
        }
    };

    const switchCamera = async () => {
        try {
            console.log('Switching camera...');
            await camera.flip();
        } catch (error) {
            console.error('Error switching camera:', error);
        }
    };

    return (
        <View style={[styles.container, { bottom: insets.bottom + 20 }]} pointerEvents="box-none">
            <View style={styles.controlsRow} pointerEvents="auto">
                {/* Microphone Toggle */}
                <TouchableOpacity
                    style={[styles.controlButton, isMute && styles.mutedButton]}
                    onPress={toggleMicrophone}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons
                        name={isMute ? "mic-off" : "mic"}
                        size={24}
                        color={isMute ? "#ff4444" : "white"}
                    />
                </TouchableOpacity>

                {/* Camera Toggle */}
                <TouchableOpacity
                    style={[styles.controlButton, isCameraMute && styles.mutedButton]}
                    onPress={toggleCamera}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons
                        name={isCameraMute ? "videocam-off" : "videocam"}
                        size={24}
                        color={isCameraMute ? "#ff4444" : "white"}
                    />
                </TouchableOpacity>

                {/* Speaker Toggle */}
                <TouchableOpacity
                    style={[styles.controlButton, isSpeakerOn && styles.activeButton]}
                    onPress={toggleSpeaker}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <MaterialIcons
                        name={isSpeakerOn ? "volume-up" : "volume-down"}
                        size={24}
                        color="white"
                    />
                </TouchableOpacity>

                {/* Camera Flip */}
                <TouchableOpacity
                    style={styles.controlButton}
                    onPress={switchCamera}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons
                        name="camera-reverse"
                        size={24}
                        color="white"
                    />
                </TouchableOpacity>

                {/* End Call Button */}
                <TouchableOpacity
                    style={styles.endCallButton}
                    onPress={handleEndCall}
                    activeOpacity={0.7}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <MaterialIcons
                        name="call-end"
                        size={28}
                        color="white"
                    />
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
        zIndex: 9999, // Increased z-index
    },
    controlsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderRadius: 30,
        minWidth: width * 0.85,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 10, // Increased elevation for Android
    },
    controlButton: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    mutedButton: {
        backgroundColor: 'rgba(255, 68, 68, 0.2)',
        borderColor: '#ff4444',
    },
    activeButton: {
        backgroundColor: 'rgba(34, 197, 94, 0.2)',
        borderColor: '#22c55e',
    },
    endCallButton: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#ff4444',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#ff4444',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 10, // Increased elevation
    },
});

export default CustomCallControls;