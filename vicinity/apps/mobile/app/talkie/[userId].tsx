import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { UserAvatar } from '../../src/features/proximity/components/UserAvatar';
import { PTTButton } from '../../src/features/talkie/components/PTTButton';
import { usePTT } from '../../src/features/talkie/hooks/usePTT';
import { useTalkieStore } from '../../src/features/talkie/store/talkieStore';
import { useAuthStore } from '../../src/features/auth/store/authStore';
import { wsManager } from '../../src/lib/websocket';
import { API_BASE_URL } from '../../src/lib/constants';

interface PeerUser {
  id: string;
  username: string;
  avatar_url: string | null;
  is_online: boolean;
}

export default function TalkieScreen() {
  const { userId: peerId } = useLocalSearchParams<{ userId: string }>();
  const navigation = useNavigation();
  const { session } = useAuthStore();
  const localUserId = session?.user.id ?? '';
  const { isReceiving, receivingFromUserId } = useTalkieStore();
  const { startRecording, stopRecording } = usePTT(localUserId, peerId);

  const [peer, setPeer] = useState<PeerUser | null>(null);

  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);

  // Fetch peer user data
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/users/${peerId}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.data) {
          setPeer(json.data);
          navigation.setOptions({ title: json.data.username });
        }
      })
      .catch(() => null);
  }, [peerId]);

  // Connect WS with real user id
  useEffect(() => {
    if (localUserId) wsManager.connect(localUserId);
  }, [localUserId]);

  // Receiving pulse animation
  useEffect(() => {
    if (isReceiving && receivingFromUserId === peerId) {
      pulseScale.value = withRepeat(withTiming(1.3, { duration: 600 }), -1, true);
      pulseOpacity.value = withRepeat(withTiming(0.6, { duration: 600 }), -1, true);
    } else {
      cancelAnimation(pulseScale);
      cancelAnimation(pulseOpacity);
      pulseScale.value = withTiming(1);
      pulseOpacity.value = withTiming(0);
    }
  }, [isReceiving, receivingFromUserId, peerId]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  if (!peer) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator color="#1D9BF0" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background items-center justify-center gap-8">
      {/* Peer avatar with receiving pulse */}
      <View className="items-center justify-center">
        <Animated.View
          style={[pulseStyle, { position: 'absolute', width: 120, height: 120, borderRadius: 60 }]}
          className="bg-accent/20"
        />
        <UserAvatar
          avatarUrl={peer.avatar_url}
          username={peer.username}
          isOnline={peer.is_online}
          size={96}
        />
      </View>

      <View className="items-center gap-1">
        <Text className="text-text-primary text-2xl font-bold">{peer.username}</Text>
        {isReceiving && receivingFromUserId === peerId ? (
          <Text className="text-accent text-sm font-semibold">Speaking...</Text>
        ) : (
          <Text className="text-text-secondary text-sm">Hold button to talk</Text>
        )}
      </View>

      <PTTButton onPressIn={startRecording} onPressOut={stopRecording} />
    </View>
  );
}
