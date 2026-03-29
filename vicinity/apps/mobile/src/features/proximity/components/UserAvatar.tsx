import React from 'react';
import { View, Text, Image } from 'react-native';

interface UserAvatarProps {
  avatarUrl: string | null;
  username: string;
  isOnline: boolean;
  size?: number;
}

export function UserAvatar({ avatarUrl, username, isOnline, size = 40 }: UserAvatarProps) {
  const initials = username.slice(0, 2).toUpperCase();

  return (
    <View style={{ width: size, height: size }} className="relative">
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
        />
      ) : (
        <View
          style={{ width: size, height: size, borderRadius: size / 2 }}
          className="bg-surface items-center justify-center border border-border"
        >
          <Text
            style={{ fontSize: size * 0.35 }}
            className="text-text-primary font-semibold"
          >
            {initials}
          </Text>
        </View>
      )}
      <View
        style={{
          width: size * 0.28,
          height: size * 0.28,
          borderRadius: size * 0.14,
          bottom: 0,
          right: 0,
        }}
        className={`absolute border-2 border-background ${isOnline ? 'bg-online' : 'bg-offline'}`}
      />
    </View>
  );
}
