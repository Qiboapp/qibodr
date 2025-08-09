import { Link, useRouter } from 'expo-router'
import { SafeAreaView, Text, TextInput, TouchableOpacity, View, Alert } from 'react-native'
import React from 'react'
import { Ionicons } from '@expo/vector-icons'
import GoogleSignIn from '../components/GoogleSignIn'
import { auth } from '../../../FirebaseConfig'
import { signInWithEmailAndPassword } from 'firebase/auth'

export default function SignIn() {

  const router = useRouter()

  const [emailAddress, setEmailAddress] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPassword, setShowPassword] = React.useState(false)
  const [loading, setLoading] = React.useState(false)

  // Handle the submission of the sign-in form
  const onSignInPress = async () => {
    console.log("hello")
    setLoading(true)
    try {
      const user = await signInWithEmailAndPassword(auth, emailAddress , password)
      console.log("current user: ", user);
     
    } catch (err) {
      console.error(JSON.stringify(err, null, 2))
      Alert.alert('Error', 'Invalid email or password. Please try again.')
    } finally {
      setLoading(false)
    }
  }



  return (
    <SafeAreaView className='flex-1 bg-white'>
      <View className='flex-1 px-6 justify-center'>
        {/* Header */}
        <View className='mb-8'>
          <Text className='text-3xl font-bold text-gray-900 mb-2'>Welcome back</Text>
          <Text className='text-gray-600 text-base'>Sign in to your account</Text>
        </View>

        {/* Form */}
        <View className='space-y-4'>
          {/* Email Input */}
          <View>
            <Text className='text-sm font-medium text-gray-700 mb-2'>Email</Text>
            <TextInput
              autoCapitalize="none"
              value={emailAddress}
              placeholder="Enter your email"
              onChangeText={setEmailAddress}
              className='w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 focus:border-blue-500 focus:bg-white'
              keyboardType="email-address"
              autoComplete="email"
            />
          </View>

          {/* Password Input */}
          <View>
            <Text className='text-sm font-medium text-gray-700 mb-2'>Password</Text>
            <View className='relative'>
              <TextInput
                value={password}
                placeholder="Enter your password"
                secureTextEntry={!showPassword}
                onChangeText={setPassword}
                className='w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 focus:border-blue-500 focus:bg-white'
                autoComplete="password"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                className='absolute right-3 top-3'
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color="#6B7280"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Sign In Button */}
          <TouchableOpacity
            onPress={onSignInPress}
            disabled={loading || !emailAddress || !password}
            className={`w-full py-3 rounded-lg mt-6 ${
              loading || !emailAddress || !password
                ? 'bg-gray-300'
                : 'bg-blue-600 active:bg-blue-700'
            }`}
          >
            <Text className='text-white text-center font-semibold text-base'>
              {loading ? 'Signing in...' : 'Sign In'}
            </Text>
          </TouchableOpacity>

          {/* Divider */}
          <View className='flex-row items-center my-6'>
            <View className='flex-1 h-px bg-gray-300' />
            <Text className='px-4 text-gray-500 text-sm'>or</Text>
            <View className='flex-1 h-px bg-gray-300' />
          </View>

          {/* Google Sign In Button */}
          {/* <GoogleSignIn /> */}
        </View>

        {/* Footer */}
        <View className='mt-8 flex-row justify-center'>
          <Text className='text-gray-600 text-base'>Don't have an account? </Text>
          <Link href="/sign-up" asChild>
            <TouchableOpacity>
              <Text className='text-blue-600 font-medium text-base'>Sign up</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </SafeAreaView>
  )
}