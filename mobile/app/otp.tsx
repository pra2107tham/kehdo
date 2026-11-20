import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';

export default function OtpScreen() {
  const router = useRouter();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  const verify = () => {
    if (otp.length !== 6) {
      setError('कृपया 6 अंकों का OTP दर्ज करें।');
      return;
    }
    setError('');
    router.push('/payment');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconBox}>
          <Lock size={26} color={Colors.blue} />
        </View>
        <Text style={styles.headline}>OTP दर्ज कीजिए</Text>
        <Text style={styles.subline}>
          आपके फ़ोन पर आया 6 अंकों का कोड टाइप करें। सुरक्षा के लिए OTP बोलकर नहीं पढ़ा जाता।
        </Text>

        <TextInput
          value={otp}
          onChangeText={(t) => {
            setError('');
            setOtp(t.replace(/[^0-9]/g, ''));
          }}
          keyboardType="number-pad"
          maxLength={6}
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          placeholder="• • • • • •"
          style={styles.otpInput}
        />

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable onPress={verify} style={styles.cta}>
          <Text style={styles.ctaText}>सत्यापित करें (Verify)</Text>
        </Pressable>

        <Pressable onPress={() => setOtp('')} style={styles.resendBtn}>
          <Text style={styles.resendText}>OTP दोबारा भेजें</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { flex: 1, padding: 24, justifyContent: 'center' },
  iconBox: {
    width: Sizes.input,
    height: Sizes.input,
    borderRadius: Sizes.input / 2,
    backgroundColor: Colors.blueTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headline: { fontFamily: Typography.bold, fontSize: 26, color: Colors.ink },
  subline: { fontFamily: Typography.regular, fontSize: 15, lineHeight: 23, color: Colors.inkSecondary, marginTop: 6, marginBottom: 24 },
  otpInput: {
    height: 56,
    borderRadius: Radii.tile,
    backgroundColor: Colors.surface,
    textAlign: 'center',
    fontSize: 28,
    letterSpacing: 12,
    fontFamily: Typography.bold,
    color: Colors.ink,
    marginBottom: 12,
  },
  error: { fontFamily: Typography.medium, fontSize: 14, color: Colors.red, marginBottom: 12 },
  cta: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  ctaText: { fontFamily: Typography.bold, fontSize: 17, color: '#FFFFFF' },
  resendBtn: {
    height: Sizes.controlSm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  resendText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.blue },
});
