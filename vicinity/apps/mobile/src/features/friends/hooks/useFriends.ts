import { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import type { User } from '../../../types';

interface FriendWithStatus extends User {
  friendship_status: 'pending' | 'accepted' | 'blocked';
}

export function useFriends(userId: string) {
  const [friends, setFriends] = useState<FriendWithStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    async function fetchFriends() {
      setIsLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('friendships')
        .select(`
          status,
          requester:requester_id(id, username, avatar_url, is_online, created_at),
          addressee:addressee_id(id, username, avatar_url, is_online, created_at)
        `)
        .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
        .eq('status', 'accepted');

      if (fetchError) {
        setError(fetchError.message);
        setIsLoading(false);
        return;
      }

      const friendList: FriendWithStatus[] = (data ?? []).map((row: any) => {
        const friend = row.requester?.id === userId ? row.addressee : row.requester;
        return { ...friend, friendship_status: row.status };
      }).filter(Boolean);

      setFriends(friendList);
      setIsLoading(false);
    }

    fetchFriends();
  }, [userId]);

  return { friends, isLoading, error };
}
