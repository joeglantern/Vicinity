import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { UserAvatar } from '../../src/features/proximity/components/UserAvatar';
import { useAuthStore } from '../../src/features/auth/store/authStore';
import { supabase } from '../../src/lib/supabase';
import type { User, Group } from '../../src/types';

interface GroupMemberWithUser extends User {
  joined_at: string;
}

export default function GroupScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const navigation = useNavigation();
  const router = useRouter();
  const { session } = useAuthStore();
  const currentUserId = session?.user.id ?? '';

  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMemberWithUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchGroupData() {
      setIsLoading(true);

      const [groupResult, membersResult] = await Promise.all([
        supabase.from('groups').select('*').eq('id', groupId).single(),
        supabase
          .from('group_members')
          .select('joined_at, users(*)')
          .eq('group_id', groupId),
      ]);

      if (groupResult.data) {
        setGroup(groupResult.data as Group);
        navigation.setOptions({ title: groupResult.data.name });
      }

      if (membersResult.data) {
        const memberList = membersResult.data
          .map((row: any) => ({
            ...row.users,
            joined_at: row.joined_at,
          }))
          .filter(Boolean) as GroupMemberWithUser[];
        setMembers(memberList);
      }

      setIsLoading(false);
    }

    fetchGroupData();
  }, [groupId]);

  if (isLoading) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator color="#1D9BF0" />
      </View>
    );
  }

  if (!group) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <Text className="text-text-secondary">Group not found</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      {/* Group header */}
      <View className="px-4 py-4 border-b border-border">
        <Text className="text-text-primary text-xl font-bold">{group.name}</Text>
        <Text className="text-text-secondary text-sm mt-1">
          {members.length} member{members.length !== 1 ? 's' : ''} · Within {group.radius_m}m
        </Text>
      </View>

      {/* Members list */}
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              if (item.id !== currentUserId) router.push(`/talkie/${item.id}`);
            }}
            className="flex-row items-center px-4 py-3 active:bg-surface"
          >
            <UserAvatar
              avatarUrl={item.avatar_url}
              username={item.username}
              isOnline={item.is_online}
              size={44}
            />
            <View className="ml-3 flex-1">
              <Text className="text-text-primary font-semibold">
                {item.username}
                {item.id === currentUserId ? ' (You)' : ''}
              </Text>
              <Text className={`text-sm mt-0.5 ${item.is_online ? 'text-online' : 'text-text-secondary'}`}>
                {item.is_online ? 'Online' : 'Offline'}
              </Text>
            </View>
            {item.id !== currentUserId && item.is_online && (
              <Text className="text-accent text-sm">Talk →</Text>
            )}
          </Pressable>
        )}
        ItemSeparatorComponent={() => <View className="h-px bg-border mx-4" />}
      />
    </View>
  );
}
