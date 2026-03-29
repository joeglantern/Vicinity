import { useState, useEffect, useCallback } from 'react';
import { API_BASE_URL } from '../../../lib/constants';
import type { Group } from '../../../types';

export function useGroups(userId: string) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGroups = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/groups`);
      const json = await response.json() as { data: Group[]; error: string | null };
      if (json.error) throw new Error(json.error);
      setGroups(json.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch groups');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const joinGroup = useCallback(async (groupId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/groups/${groupId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const json = await response.json();
      if (json.error) throw new Error(json.error);
      return true;
    } catch (err) {
      console.error('[Groups] Join failed:', err);
      return false;
    }
  }, [userId]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  return { groups, isLoading, error, fetchGroups, joinGroup };
}
