
import {
    CallContent,
    StreamCall,
    useStreamVideoClient,
} from "@stream-io/video-react-native-sdk";
import { useLocalSearchParams } from "expo-router";
// const callId = "MzOuGwwYbgOn2X2y2toieJy1fU43";

const call = () => {
    const {id} = useLocalSearchParams();

    const client = useStreamVideoClient();
    const call = client.call("default", id);
    call.join({ create: true });


    return (


        <StreamCall call={call}>
            <CallContent />
        </StreamCall>


    )
}

export default call