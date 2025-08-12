import { useCalls } from '@stream-io/video-react-native-sdk'
import { router } from 'expo-router';
import React, { useEffect } from 'react'

const CallProvider = ({children}) => {
    // console.warn("CALL PROVIDER")

    const calls = useCalls();
    const call = calls[0];

    useEffect(() => {
        if(!call) {
            return;
        }

        console.warn("THERE IS AN ACTIVE CALL WITH ID: ", call.id)
        router.push(`/call/${call.id}`)
    }, [call])

  return (
    <>
    {children}
    </>
  )
}

export default CallProvider