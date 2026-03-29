import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useProximityStore } from '../../proximity/store/proximityStore';
import type { Group } from '../../../types';

interface GroupSuggestionBannerProps {
  onJoin: (groupId: string) => void;
}

export function GroupSuggestionBanner({ onJoin }: GroupSuggestionBannerProps) {
  const { groupSuggestion, dismissGroupSuggestion } = useProximityStore();

  if (!groupSuggestion) return null;

  const group: Group = groupSuggestion;

  return (
    <View className="mx-4 mb-3 bg-accent/10 border border-accent/30 rounded-2xl px-4 py-3 flex-row items-center">
      <View className="flex-1">
        <Text className="text-accent font-semibold text-sm">People nearby</Text>
        <Text className="text-text-primary font-bold text-base mt-0.5">{group.name}</Text>
        <Text className="text-text-secondary text-xs mt-0.5">
          Within {group.radius_m}m — tap to join
        </Text>
      </View>
      <View className="flex-row gap-2 ml-3">
        <Pressable
          onPress={() => onJoin(group.id)}
          className="bg-accent px-4 py-2 rounded-full"
        >
          <Text className="text-white font-semibold text-sm">Join</Text>
        </Pressable>
        <Pressable
          onPress={dismissGroupSuggestion}
          className="bg-surface px-3 py-2 rounded-full"
        >
          <Text className="text-text-secondary text-sm">✕</Text>
        </Pressable>
      </View>
    </View>
  );
}
