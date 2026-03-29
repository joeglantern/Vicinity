import React, { useState, useEffect } from 'react';
import { View, Text, Switch, Pressable, Alert, ActivityIndicator } from 'react-native';
import { UserAvatar } from '../../src/features/proximity/components/UserAvatar';
import { useAuthStore } from '../../src/features/auth/store/authStore';
import { supabase } from '../../src/lib/supabase';
import { API_BASE_URL } from '../../src/lib/constants';

interface UserProfile {
  username: string;
  avatar_url: string | null;
  is_online: boolean;
}

export default function ProfileScreen() {
  const { session } = useAuthStore();
  const userId = session?.user.id ?? '';

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (!userId) return;
    fetch(`${API_BASE_URL}/api/users/${userId}`)
      .then((r) => r.json())
      .then((json) => { if (json.data) setProfile(json.data); })
      .catch(() => null);
  }, [userId]);

  async function toggleOnlineStatus(value: boolean) {
    if (!profile) return;
    setIsUpdating(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_online: value }),
      });
      if (response.ok) {
        setProfile((prev) => prev ? { ...prev, is_online: value } : prev);
      } else {
        Alert.alert('Error', 'Failed to update status');
      }
    } catch {
      Alert.alert('Error', 'Network error');
    } finally {
      setIsUpdating(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert('Error', error.message);
  }

  if (!profile) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator color="#1D9BF0" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      {/* Profile header */}
      <View className="items-center pt-10 pb-6 border-b border-border">
        <UserAvatar
          avatarUrl={profile.avatar_url}
          username={profile.username}
          isOnline={profile.is_online}
          size={80}
        />
        <Text className="text-text-primary text-xl font-bold mt-4">{profile.username}</Text>
        <Text className={`text-sm mt-1 ${profile.is_online ? 'text-online' : 'text-text-secondary'}`}>
          {profile.is_online ? 'Online' : 'Offline'}
        </Text>
        <Text className="text-text-secondary text-xs mt-1">{session?.user.email}</Text>
      </View>

      {/* Settings */}
      <View className="px-4 mt-6">
        <View className="flex-row items-center justify-between py-4 border-b border-border">
          <View>
            <Text className="text-text-primary font-semibold">Appear Online</Text>
            <Text className="text-text-secondary text-sm mt-0.5">
              Let nearby users find you
            </Text>
          </View>
          {isUpdating ? (
            <ActivityIndicator color="#1D9BF0" />
          ) : (
            <Switch
              value={profile.is_online}
              onValueChange={toggleOnlineStatus}
              trackColor={{ false: '#2F3336', true: '#1D9BF0' }}
              thumbColor="#FFFFFF"
            />
          )}
        </View>

        <Pressable className="py-4 border-b border-border">
          <Text className="text-text-primary font-semibold">Edit Profile</Text>
          <Text className="text-text-secondary text-sm mt-0.5">Change username or avatar</Text>
        </Pressable>

        <Pressable className="py-4 border-b border-border">
          <Text className="text-text-primary font-semibold">Privacy Settings</Text>
          <Text className="text-text-secondary text-sm mt-0.5">Control who can see you</Text>
        </Pressable>

        <Pressable onPress={signOut} className="py-4 mt-6">
          <Text className="text-red-400 font-semibold">Sign Out</Text>
        </Pressable>
      </View>
    </View>
  );
}
