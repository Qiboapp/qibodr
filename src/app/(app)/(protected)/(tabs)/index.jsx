import { View, Text, TouchableOpacity } from 'react-native'
import React from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Link, router } from 'expo-router'

const index = () => {
  return (
    <SafeAreaView className='flex-1 bg-white'>
      <Text>index</Text>
      {/* <Link href="/(app)/(protected)/profile-info"> */}
        {/* <TouchableOpacity onPress={() => router.navigate("/profile-info")}>
            <Text>Open</Text>
        </TouchableOpacity> */}
      {/* </Link> */}
    </SafeAreaView>
  )
}

export default index