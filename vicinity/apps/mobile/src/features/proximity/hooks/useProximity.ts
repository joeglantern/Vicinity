import { useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import { useProximityStore } from '../store/proximityStore';
import { API_BASE_URL, SCAN_INTERVAL_MS, SCAN_RADIUS_M } from '../../../lib/constants';
import type { NearbyUser, Group } from '../../../types';

export function useProximity(userId: string) {
  const { setNearbyUsers, setGroupSuggestion, setIsScanning, setLocation } = useProximityStore();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const latestCoordsRef = useRef<{ lat: number; lng: number } | null>(null);

  async function scan(lat: number, lng: number) {
    setIsScanning(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, lat, lng, radiusMeters: SCAN_RADIUS_M }),
      });

      if (!response.ok) return;

      const json = await response.json() as {
        data: { nearby: NearbyUser[]; groupSuggestion: Group | null };
        error: null | string;
      };

      if (json.data) {
        setNearbyUsers(json.data.nearby ?? []);
        setGroupSuggestion(json.data.groupSuggestion);
      }
    } catch (err) {
      console.warn('[Proximity] Scan failed:', err);
    } finally {
      setIsScanning(false);
    }
  }

  useEffect(() => {
    let mounted = true;

    async function start() {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('[Proximity] Location permission denied');
        return;
      }

      locationSubscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 2000,
          distanceInterval: 10,
        },
        (loc) => {
          if (!mounted) return;
          const { latitude, longitude } = loc.coords;
          setLocation(latitude, longitude);
          latestCoordsRef.current = { lat: latitude, lng: longitude };
        }
      );

      // Start periodic scan
      intervalRef.current = setInterval(() => {
        if (latestCoordsRef.current) {
          scan(latestCoordsRef.current.lat, latestCoordsRef.current.lng);
        }
      }, SCAN_INTERVAL_MS);
    }

    start();

    return () => {
      mounted = false;
      locationSubscriptionRef.current?.remove();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [userId]);
}
