import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { Volume2, Edit3, CheckCircle2 } from 'lucide-react-native';
import { Colors, Radii, Sizes, Typography } from '../src/theme/tokens';

const SUMMARY_SPEECH =
  'चालुक्य एक्सप्रेस, 21 नवंबर, 3A एसी क्लास, दादर से तिरुपति। यात्री सुनीता शर्मा, 55 वर्ष। कन्फर्म सीट उपलब्ध है। कुल किराया दो हजार दो सौ पैंतालीस रुपये। आगे बढ़ने के लिए हाँ बोलें या बटन दबाएँ।';

export default function ReviewScreen() {
  const router = useRouter();

  const readAloud = () => {
    Speech.stop();
    Speech.speak(SUMMARY_SPEECH, { language: 'hi-IN', rate: 0.92 });
  };

  useEffect(() => {
    readAloud();
    return () => {
      Speech.stop();
    };
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.headline}>एक बार जाँच लीजिए</Text>
        <Pressable onPress={readAloud} style={styles.listenPill}>
          <Volume2 size={18} color={Colors.blue} />
          <Text style={styles.listenText}>दोबारा सुनिए</Text>
        </Pressable>

        <View style={styles.summaryCard}>
          <Text style={styles.trainName}>11021 · चालुक्य एक्सप्रेस</Text>
          <Text style={styles.route}>दादर (DR) → तिरुपति (TPTY)</Text>
          <Text style={styles.meta}>शनिवार, 21 नवंबर · दोपहर 3:35 → अगले दिन दोपहर 3:10</Text>

          <View style={styles.badge}>
            <Text style={styles.badgeText}>कन्फर्म सीट उपलब्ध है · 3A (AC)</Text>
          </View>

          <View style={styles.divider} />
          <Text style={styles.sectionLabel}>यात्री</Text>
          <Text style={styles.passenger}>सुनीता शर्मा · 55 वर्ष · महिला (नीचे की बर्थ)</Text>

          <View style={styles.divider} />
          <View style={styles.fareRow}>
            <Text style={styles.fareLabel}>कुल किराया</Text>
            <Text style={styles.fareValue}>₹2,245</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.actions}>
        <Pressable onPress={() => router.back()} style={styles.secondaryBtn}>
          <Edit3 size={18} color={Colors.ink} />
          <Text style={styles.secondaryText}>बदलिए</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            Speech.stop();
            router.push('/otp');
          }}
          style={styles.primaryBtn}
        >
          <CheckCircle2 size={20} color="#FFFFFF" />
          <Text style={styles.primaryText}>हाँ, बुक कीजिए</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: 20, paddingBottom: 96 },
  headline: { fontFamily: Typography.bold, fontSize: 26, color: Colors.ink },
  listenPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.blueTint,
    paddingHorizontal: 16,
    height: Sizes.controlSm,
    borderRadius: Radii.pill,
    marginTop: 10,
    marginBottom: 14,
  },
  listenText: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.blue },
  summaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.card,
    padding: Sizes.cardPadding,
  },
  trainName: { fontFamily: Typography.bold, fontSize: 19, color: Colors.ink },
  route: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.blue, marginTop: 4 },
  meta: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary, marginTop: 4 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.greenTint,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    marginTop: 14,
  },
  badgeText: { fontFamily: Typography.semiBold, fontSize: 13, color: Colors.greenText },
  divider: { height: 1, backgroundColor: Colors.surfaceMuted, marginVertical: 12 },
  sectionLabel: { fontFamily: Typography.semiBold, fontSize: 13, color: Colors.inkSecondary },
  passenger: { fontFamily: Typography.medium, fontSize: 15, color: Colors.ink, marginTop: 4 },
  fareRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fareLabel: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.inkSecondary },
  fareValue: { fontFamily: Typography.bold, fontSize: 24, color: Colors.ink },
  actions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    backgroundColor: Colors.bg,
  },
  secondaryBtn: {
    flex: 0.42,
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryText: { fontFamily: Typography.semiBold, fontSize: 15, color: Colors.ink },
  primaryBtn: {
    flex: 0.58,
    height: Sizes.control,
    borderRadius: Radii.pill,
    backgroundColor: Colors.green,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: { fontFamily: Typography.bold, fontSize: 16, color: '#FFFFFF' },
});
