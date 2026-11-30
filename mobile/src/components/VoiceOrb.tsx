import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSpring,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Mic, Loader2, Volume2 } from 'lucide-react-native';
import { Colors } from '../theme/tokens';

export type OrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

interface VoiceOrbProps {
  state: OrbState;
  size?: number;
  /** Live mic peak, 0..1. Makes the orb swell with the user's own voice so it
   *  is obvious the microphone is open and hearing them. */
  level?: number;
  onPress: () => void;
}

export function VoiceOrb({ state, size = 112, level = 0, onPress }: VoiceOrbProps) {
  const voice = useSharedValue(1);
  const rotation = useSharedValue(0);
  const pulse = useSharedValue(1);
  const rippleScale = useSharedValue(1);
  const rippleOpacity = useSharedValue(0.35);

  useEffect(() => {
    cancelAnimation(rotation);
    cancelAnimation(pulse);
    cancelAnimation(rippleScale);
    cancelAnimation(rippleOpacity);

    const spinDuration =
      state === 'thinking' ? 1400 : state === 'listening' ? 3200 : 7500;

    rotation.value = withRepeat(
      withTiming(360, { duration: spinDuration, easing: Easing.linear }),
      -1,
      false
    );

    if (state === 'listening' || state === 'speaking') {
      pulse.value = withRepeat(
        withTiming(1.07, { duration: 650, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
      rippleScale.value = withRepeat(
        withTiming(1.48, { duration: 1400, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
      rippleOpacity.value = withRepeat(
        withTiming(0, { duration: 1400, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
    } else {
      pulse.value = withSpring(1);
      rippleScale.value = withTiming(1.12, { duration: 600 });
      rippleOpacity.value = withTiming(0.18, { duration: 600 });
    }
  }, [state]);

  useEffect(() => {
    // Cap it: a shout should not fill the screen. Quiet speech still shows.
    const swell = state === 'listening' ? 1 + Math.min(level, 0.5) * 0.7 : 1;
    voice.value = withTiming(swell, { duration: 90, easing: Easing.out(Easing.ease) });
  }, [level, state]);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: pulse.value * voice.value },
      { rotate: `${rotation.value}deg` },
    ],
  }));

  const rippleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: rippleScale.value }],
    opacity: rippleOpacity.value,
  }));

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel="बोलने के लिए दबाइए"
      style={[styles.wrapper, { width: size * 1.45, height: size * 1.45 }]}
    >
      <Animated.View
        style={[
          styles.ripple,
          { width: size, height: size, borderRadius: size / 2 },
          rippleStyle,
        ]}
      />
      <Animated.View
        style={[
          styles.orbShadow,
          { width: size, height: size, borderRadius: size / 2 },
          orbStyle,
        ]}
      >
        <LinearGradient
          colors={[Colors.blueLight, Colors.red, Colors.yellow, Colors.green]}
          start={{ x: 0.1, y: 0.1 }}
          end={{ x: 0.9, y: 0.9 }}
          style={[styles.gradient, { borderRadius: size / 2 }]}
        />
      </Animated.View>

      <View style={styles.iconOverlay} pointerEvents="none">
        {state === 'thinking' ? (
          <Loader2 size={size * 0.32} color="#FFFFFF" strokeWidth={2.4} />
        ) : state === 'speaking' ? (
          <Volume2 size={size * 0.32} color="#FFFFFF" strokeWidth={2.4} />
        ) : (
          <Mic size={size * 0.34} color="#FFFFFF" strokeWidth={2.4} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
  ripple: {
    position: 'absolute',
    backgroundColor: Colors.blueLight,
  },
  orbShadow: {
    elevation: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
  },
  gradient: { flex: 1 },
  iconOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
