// समझाइए — the words people get stuck on, in plain Hindi, read aloud on tap.
// The same topics the voice agent explains, so both answers agree.
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ChevronRight, HelpCircle } from 'lucide-react-native';
import { Card, Screen } from '../src/ui/kit';
import { SamjhaoSheet, TOPICS, type SamjhaoTopic } from '../src/components/SamjhaoSheet';
import { usePrefs } from '../src/prefs';
import { t } from '../src/i18n';
import { Colors, Typography } from '../src/theme/tokens';

export default function HelpScreen() {
  const { lang } = usePrefs();
  const [topic, setTopic] = useState<SamjhaoTopic | null>(null);

  return (
    <Screen title={t(lang).help}>
      <Text style={styles.lede}>
        जो शब्द टिकट पर दिखते हैं, उनका मतलब। किसी भी सवाल पर दबाइए — पढ़कर सुनाया जाएगा।
      </Text>
      {(Object.keys(TOPICS) as SamjhaoTopic[]).map((key, i) => (
        <Card key={key} delay={i * 40} onPress={() => setTopic(key)}>
          <View style={styles.row}>
            <View style={styles.icon}>
              <HelpCircle size={20} color={Colors.primary} />
            </View>
            <View style={styles.body}>
              <Text style={styles.title}>{TOPICS[key].title}</Text>
              <Text style={styles.short} numberOfLines={2}>
                {TOPICS[key].body}
              </Text>
            </View>
            <ChevronRight size={18} color={Colors.inkMuted} />
          </View>
        </Card>
      ))}
      <SamjhaoSheet
        visible={topic !== null}
        initialTopic={topic ?? 'RAC'}
        onClose={() => setTopic(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  lede: {
    fontFamily: Typography.regular, fontSize: 15, color: Colors.inkSecondary,
    lineHeight: 23, paddingHorizontal: 4, paddingBottom: 6,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: {
    width: 42, height: 42, borderRadius: 999, backgroundColor: Colors.primaryTint,
    alignItems: 'center', justifyContent: 'center',
  },
  body: { flex: 1, gap: 3 },
  title: { fontFamily: Typography.semiBold, fontSize: 16, color: Colors.ink },
  short: { fontFamily: Typography.regular, fontSize: 14, color: Colors.inkSecondary, lineHeight: 20 },
});
