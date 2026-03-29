import React, { useCallback } from 'react';
import { Text, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useTalkieStore } from '../store/talkieStore';

interface PTTButtonProps {
  onPressIn: () => void;
  onPressOut: () => void;
}

export function PTTButton({ onPressIn, onPressOut }: PTTButtonProps) {
  const { isRecording } = useTalkieStore();
  const scale = useSharedValue(1);
  const ringOpacity = useSharedValue(0);
  const ringScale = useSharedValue(1);

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const handlePressIn = useCallback(() => {
    scale.value = withSpring(1.12, { damping: 15, stiffness: 300 });
    ringOpacity.value = withTiming(0.5, { duration: 150 });
    ringScale.value = withRepeat(
      withTiming(1.4, { duration: 800 }),
      -1,
      true
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onPressIn();
  }, [onPressIn]);

  const handlePressOut = useCallback(() => {
    scale.value = withSpring(1, { damping: 15, stiffness: 300 });
    cancelAnimation(ringScale);
    ringOpacity.value = withTiming(0, { duration: 200 });
    ringScale.value = withTiming(1, { duration: 200 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPressOut();
  }, [onPressOut]);

  return (
    <Animated.View className="items-center justify-center">
      {/* Pulsing ring */}
      <Animated.View
        style={[ringStyle, { position: 'absolute', width: 120, height: 120, borderRadius: 60 }]}
        className="border-2 border-accent"
      />

      {/* PTT button */}
      <Pressable onPressIn={handlePressIn} onPressOut={handlePressOut}>
        <Animated.View
          style={buttonStyle}
          className={`w-24 h-24 rounded-full items-center justify-center ${
            isRecording ? 'bg-red-500' : 'bg-accent'
          }`}
        >
          <Text className="text-white text-2xl">🎙</Text>
          <Text className="text-white text-xs mt-1 font-semibold">
            {isRecording ? 'Release' : 'Hold'}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
