import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { UserAvatar } from '../../proximity/components/UserAvatar';
import type { User } from '../../../types';

interface FriendCardProps {
  friend: User;
}

export function FriendCard({ friend }: FriendCardProps) {
  const router = useRouter();

  return (
    <Pressable
      onPress={() => router.push(`/talkie/${friend.id}`)}
      className="flex-row items-center px-4 py-3 active:bg-surface"
    >
      <UserAvatar
        avatarUrl={friend.avatar_url}
        username={friend.username}
        isOnline={friend.is_online}
        size={48}
      />
      <View className="ml-3 flex-1">
        <Text className="text-text-primary font-semibold text-base">{friend.username}</Text>
        <Text className={`text-sm mt-0.5 ${friend.is_online ? 'text-online' : 'text-text-secondary'}`}>
          {friend.is_online ? 'Online' : 'Offline'}
        </Text>
      </View>
      {friend.is_online && (
        <View className="bg-accent/20 px-3 py-1 rounded-full">
          <Text className="text-accent text-xs font-semibold">Talk</Text>
        </View>
      )}
    </Pressable>
  );
}
