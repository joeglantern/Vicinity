import React from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { FriendCard } from '../../src/features/friends/components/FriendCard';
import { useFriends } from '../../src/features/friends/hooks/useFriends';
import { useAuthStore } from '../../src/features/auth/store/authStore';

export default function FriendsScreen() {
  const { session } = useAuthStore();
  const userId = session?.user.id ?? '';
  const { friends, isLoading, error } = useFriends(userId);

  if (isLoading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator color="#1D9BF0" />
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 bg-background items-center justify-center px-4">
        <Text className="text-red-400 text-center">{error}</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={friends}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <FriendCard friend={item} />}
        ItemSeparatorComponent={() => <View className="h-px bg-border mx-4" />}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-20">
            <Text className="text-text-secondary text-base">No friends yet</Text>
            <Text className="text-text-secondary text-sm mt-2 text-center px-8">
              Find people nearby on the Radar tab to connect
            </Text>
          </View>
        }
        contentContainerStyle={friends.length === 0 ? { flex: 1 } : undefined}
      />
    </View>
  );
}
