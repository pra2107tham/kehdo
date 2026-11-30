import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import * as Speech from 'expo-speech';
import { Volume2, X } from 'lucide-react-native';
import { Colors, Radii, Typography } from '../theme/tokens';

export const TOPICS = {
  RAC: {
    title: 'RAC क्या होता है?',
    body: 'RAC में आपको ट्रेन में बैठने की पक्की जगह मिलती है। अगर कोई यात्री टिकट रद्द करता है, तो आपको सोने की पूरी बर्थ मिल जाती है।',
  },
  WL: {
    title: 'Waitlist (वेटलिस्ट) क्या है?',
    body: 'अभी सीट खाली नहीं है। दूसरे यात्रियों के टिकट रद्द होने पर यह कन्फर्म हो सकती है। चार्ट बनने तक कन्फर्म न हो, तो पूरा पैसा वापस आ जाता है।',
  },
  TATKAL: {
    title: 'Tatkal (तत्काल) टिकट क्या है?',
    body: 'यात्रा से एक दिन पहले खुलने वाला टिकट। AC के लिए सुबह 10 बजे और स्लीपर के लिए 11 बजे बुकिंग शुरू होती है।',
  },
  CLASS: {
    title: '3A और Sleeper में क्या फ़र्क है?',
    body: 'Sleeper में पंखे और खुली खिड़की होती है और किराया कम होता है। 3A में AC, कंबल और चादर मिलती है।',
  },
  CANCEL: {
    title: 'टिकट रद्द करने पर कितना कटेगा?',
    body: 'ट्रेन छूटने से 48 घंटे पहले कन्फर्म टिकट रद्द करने पर स्लीपर में ₹120 और 3A में ₹180 प्रति यात्री कटते हैं। बाकी पैसा तीन से पाँच दिन में वापस आ जाता है। आपके अपने टिकट पर कितना कटेगा, यह रद्द करने से पहले स्क्रीन पर दिखेगा।',
  },
  ID: {
    title: 'कौन-सा पहचान पत्र चाहिए?',
    body: 'यात्रा के समय आधार, वोटर आईडी, पैन, पासपोर्ट या ड्राइविंग लाइसेंस में से कोई एक मूल दस्तावेज़ साथ रखिए। फ़ोन में mAadhaar या DigiLocker भी चलता है।',
  },
  KIDS: {
    title: 'बच्चों का किराया कितना है?',
    body: 'पाँच साल से छोटे बच्चे का टिकट नहीं लगता। पाँच से ग्यारह साल तक, अलग बर्थ न लें तो लगभग आधा किराया लगता है।',
  },
};

export type SamjhaoTopic = keyof typeof TOPICS;

export function SamjhaoSheet({
  visible,
  initialTopic = 'RAC',
  onClose,
}: {
  visible: boolean;
  initialTopic?: SamjhaoTopic;
  onClose: () => void;
}) {
  const [topic, setTopic] = useState<SamjhaoTopic>(initialTopic);
  const [speaking, setSpeaking] = useState(false);

  const speakCurrent = () => {
    Speech.stop();
    setSpeaking(true);
    Speech.speak(`${TOPICS[topic].title} ${TOPICS[topic].body}`, {
      language: 'hi-IN',
      rate: 0.92,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
    });
  };

  const handleClose = () => {
    Speech.stop();
    setSpeaking(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <Pressable style={styles.backdrop} onPress={handleClose} />
      <Animated.View
        entering={SlideInDown.duration(320)}
        exiting={SlideOutDown.duration(220)}
        style={styles.sheet}
      >
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>आसान भाषा में समझिए</Text>
          <Pressable onPress={handleClose} style={styles.closeBtn} hitSlop={12}>
            <X size={22} color={Colors.inkSecondary} />
          </Pressable>
        </View>

        <View style={styles.chips}>
          {(Object.keys(TOPICS) as SamjhaoTopic[]).map((key) => {
            const active = topic === key;
            return (
              <Pressable
                key={key}
                onPress={() => {
                  Speech.stop();
                  setSpeaking(false);
                  setTopic(key);
                }}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{key}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.topicTitle}>{TOPICS[topic].title}</Text>
          <Text style={styles.topicBody}>{TOPICS[topic].body}</Text>
        </View>

        <Pressable onPress={speakCurrent} style={styles.speakBtn}>
          <Volume2 size={20} color="#FFFFFF" />
          <Text style={styles.speakText}>
            {speaking ? 'सुन रहे हैं...' : 'बोलकर सुनाइए'}
          </Text>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.bg,
    borderTopLeftRadius: Radii.sheet,
    borderTopRightRadius: Radii.sheet,
    padding: 24,
    paddingBottom: 36,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DADCE0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: Typography.bold, fontSize: 20, color: Colors.ink },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 16 },
  chip: {
    paddingHorizontal: 16,
    height: 40,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: Colors.primaryTint },
  chipText: { fontFamily: Typography.semiBold, fontSize: 14, color: Colors.inkSecondary },
  chipTextActive: { color: Colors.primary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.tile,
    padding: 18,
    marginBottom: 18,
  },
  topicTitle: { fontFamily: Typography.bold, fontSize: 17, color: Colors.ink, marginBottom: 6 },
  topicBody: { fontFamily: Typography.regular, fontSize: 15, lineHeight: 24, color: Colors.inkSecondary },
  speakBtn: {
    height: 54,
    borderRadius: Radii.pill,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  speakText: { fontFamily: Typography.semiBold, fontSize: 16, color: '#FFFFFF' },
});
