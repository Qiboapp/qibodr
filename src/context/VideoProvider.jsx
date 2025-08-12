import { View, Text, ActivityIndicator } from 'react-native'
import React, { useEffect, useState } from 'react'
import { StreamVideo, StreamVideoClient } from '@stream-io/video-react-native-sdk';
import { getStreamVideoToken } from '../utils/streamTokenProvider';
import { useAuthStore } from '../zustand/authStore';

const VideoProvider = ({ children }) => {
    const [videoClient, setVideoClient] = useState(null);
    const  user  = useAuthStore(state => state.user);

    // console.log("users:::", user);

    const apiKey = "rdwcwbcckh4t";

    // (async() => 
    // {
    //    const response = await getStreamVideoToken();

    //    console.log("response: ", response);

    // })();

    // (await getStreamVideoToken())


    useEffect(() => {
        if (!user) {
            return;
        }

        const initVideoClient = async () => {
            try {
                const response = await getStreamVideoToken();
                // console.log("response token: ", response?.token);
                const streamUser = {
                    id: user.uid, // Use the extracted ID
                    name: user.name,
                    image: "https://i.imgur.com/fR9Jz14.png",
                }
                const client = StreamVideoClient.getOrCreateInstance({ apiKey, user: streamUser, token: response.token });
                // console.log("client: ", client);
                setVideoClient(client);
            } catch (error) {
                console.log("error: ", error);
            }
        }

        if (user) {
            initVideoClient();
        }

        return () => {
            if (videoClient) {
                videoClient.disconnectUser();
            }
        }
    }, [user?.uid])

    // console.log("videoClient: ", videoClient);

    if (!videoClient) {
        return (
            <View className='flex-1 justify-center items-center'>
                <ActivityIndicator size={"large"} color={'#000'} />
                <Text>Initializing Everything</Text>
            </View>
        )
    }

    return (
        <StreamVideo client={videoClient}>
            {children}
        </StreamVideo>
    )
}

export default VideoProvider