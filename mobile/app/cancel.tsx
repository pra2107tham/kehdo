import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';

export default function CancelTicketScreen() {
  const router = useRouter();
  const [cancelled, setCancelled] = useState(false);

  const confirmCancel = () => {
    setCancelled(true);
    Speech.speak(
      'आपका टिकट रद्द हो गया है। दो हजार पाँच रुपये 3 से 5 कार्य दिवस में आपके खाते में वापस आ जाएँगे।',
      { language: 'hi-IN', rate: 0.92 }
    );
  };

  if (cancelled) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.body}>
          <View style={styles.card}>
            <Text style={styles.headline}>टिकट रद्द हो गया</Text>
            <Text style={styles.desc}>
              ₹2,005 आपके Google Pay (UPI) खाते में 3–5 दिनों में वापस आ जाएँगे।
            </Text>
          </View>
          <Pressable onPress={() => router.replace('/home')} style={styles.keepBtn}>
            <Text style={styles.keepText}>होम पर जाएँ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.body}>
        <Text style={styles.headline}>क्या आप टिकट रद्द करना चाहती हैं?</Text>
        <View style={styles.card}>
          <Text style={styles.subTitle}>रिफ़ंड का हिसाब (आसान भाषा में)</Text>
          <View style={styles.row}>
            <Text style={styles.label}>आपने दिया</Text>
            <Text style={styles.val}>₹2,245</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>रद्द करने का शुल्क (Demo)</Text>
            <Text style={[styles.val, { color: Colors.red }]}>- ₹240</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.totalLabel}>वापस मिलेंगे</Text>
            <Text style={[styles.totalVal, { color: Colors.greenText }]}>₹2,005</Text>
          </View>
          <Text style={styles.note}>पैसा 3–5 दिनों में उसी UPI खाते में वापस आएगा।</Text>
        </View>

        <Pressable onPress={() => router.back()} style={styles.keepBtn}>
          <Text style={styles.keepText}>नहीं, टिकट रहने दें</Text>
        </Pressable>
        <Pressable onPress={confirmCancel} style={styles.cancelConfirmBtn}>
          <Text style={styles.cancelConfirmText}>हाँ, टिकट रद्द कीजिए</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  body: { flex: 1, padding: 24, justifyContent: 'center' },
  headline: { fontFamily: Typography.bold, fontSize: 24, color: Colors.ink, marginBottom: 16 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
    marginBottom: 16,
  },
  subTitle: { fontFamily: Typography.bold, fontSize: 16, color: Colors.ink, marginBottom: 12 },
  desc: { fontFamily: Typography.regular, fontSize: 15, lineHeight: 24, color: Colors.inkSecondary },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 6 },
  label: { fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary },
  val: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.ink },
  divider: { height: 1, backgroundColor: Colors.surfaceMuted, marginVertical: 12 },
  totalLabel: { fontFamily: Typography.bold, fontSize: 16, color: Colors.ink },
  totalVal: { fontFamily: Typography.bold, fontSize: 22 },
  note: { fontFamily: Typography.regular, fontSize: 13, color: Colors.inkSecondary, marginTop: 10 },
  keepBtn: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  keepText: { fontFamily: Typography.bold, fontSize: 16, color: '#FFFFFF' },
  cancelConfirmBtn: {
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.redTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelConfirmText: { fontFamily: Typography.bold, fontSize: 16, color: Colors.red },
});
