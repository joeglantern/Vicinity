import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { RadarCanvas } from '../../src/features/proximity/components/RadarCanvas';
import { UserAvatar } from '../../src/features/proximity/components/UserAvatar';
import { GroupSuggestionBanner } from '../../src/features/groups/components/GroupSuggestionBanner';
import { useProximityStore } from '../../src/features/proximity/store/proximityStore';
import { useProximity } from '../../src/features/proximity/hooks/useProximity';
import { useGroups } from '../../src/features/groups/hooks/useGroups';
import { useAuthStore } from '../../src/features/auth/store/authStore';

export default function RadarScreen() {
  const router = useRouter();
  const { session } = useAuthStore();
  const userId = session?.user.id ?? '';
  const { nearbyUsers, isScanning } = useProximityStore();
  const { joinGroup } = useGroups(userId);

  useProximity(userId);

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ alignItems: 'center', paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-text-secondary text-xs mb-4">
          {isScanning ? 'Scanning...' : `${nearbyUsers.length} nearby`}
        </Text>

        <GroupSuggestionBanner onJoin={joinGroup} />

        <RadarCanvas />

        {/* Nearby users list */}
        <View className="w-full px-4 mt-4">
          <Text className="text-text-secondary text-xs uppercase tracking-wider mb-2">
            Nearby
          </Text>
          {nearbyUsers.length === 0 ? (
            <Text className="text-text-secondary text-sm text-center py-8">
              No one nearby yet
            </Text>
          ) : (
            nearbyUsers.map((user) => (
              <Pressable
                key={user.id}
                onPress={() => router.push(`/talkie/${user.id}`)}
                className="flex-row items-center py-3 border-b border-border active:bg-surface"
              >
                <UserAvatar
                  avatarUrl={user.avatar_url}
                  username={user.username}
                  isOnline={user.is_online}
                  size={44}
                />
                <View className="ml-3 flex-1">
                  <Text className="text-text-primary font-semibold">{user.username}</Text>
                  <Text className="text-text-secondary text-sm">
                    {Math.round(user.distance_m)}m away
                  </Text>
                </View>
                <Text className="text-accent text-sm">Talk →</Text>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}
