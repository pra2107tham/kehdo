// S6b OTP — the one screen that is never read out loud.
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { Card, Screen } from '../src/ui/kit';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';

// ponytail: demo verification. A real SMS provider replaces this check.
const DEMO_OTP = '123456';

export default function OtpScreen() {
  const router = useRouter();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  const verify = () => {
    if (otp.length !== 6) {
      setError('छह अंकों का कोड भरिए।');
      return;
    }
    if (otp !== DEMO_OTP) {
      setError('यह कोड सही नहीं है। दोबारा देखिए।');
      return;
    }
    setError('');
    router.push('/payment');
  };

  return (
    <Screen
      title="OTP सत्यापन"
      badge="S6b"
      action={{ label: 'सत्यापित कीजिए', onPress: verify }}
    >
      <Card>
        <View style={styles.iconBox}>
          <Lock size={24} color={Colors.primary} />
        </View>
        <Text style={styles.headline}>OTP दर्ज कीजिए</Text>
        <Text style={styles.subline}>
          आपके फ़ोन पर आया छह अंकों का कोड टाइप कीजिए। सुरक्षा के लिए OTP बोलकर नहीं पढ़ा जाता।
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
          placeholder="••••••"
          placeholderTextColor={Colors.inkMuted}
          style={styles.otpInput}
        />

        {!!error && <Text style={styles.error}>{error}</Text>}

        <View style={styles.row}>
          <Pressable onPress={() => setOtp(DEMO_OTP)} style={styles.demo}>
            <Text style={styles.demoText}>डेमो OTP भरें ({DEMO_OTP})</Text>
          </Pressable>
          <Pressable onPress={() => setOtp('')}>
            <Text style={styles.resendText}>दोबारा भेजें</Text>
          </Pressable>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  iconBox: {
    width: Sizes.input, height: Sizes.input, borderRadius: Radii.pill,
    backgroundColor: Colors.primaryTint, alignItems: 'center', justifyContent: 'center',
  },
  headline: { fontFamily: Typography.bold, fontSize: 23, color: Colors.ink },
  subline: { fontFamily: Typography.regular, fontSize: 15, lineHeight: 23, color: Colors.inkSecondary },
  otpInput: {
    height: 60, borderRadius: Radii.inset, backgroundColor: Colors.inset,
    textAlign: 'center', fontSize: 26, letterSpacing: 12,
    fontFamily: Typography.bold, color: Colors.ink, marginTop: 4,
  },
  error: { fontFamily: Typography.medium, fontSize: 14, color: Colors.redText },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  demo: {
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radii.pill,
    backgroundColor: Colors.yellowTint,
  },
  demoText: { fontFamily: Typography.semiBold, fontSize: 13, color: Colors.yellowText },
  resendText: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.primary },
});
