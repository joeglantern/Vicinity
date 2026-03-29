import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { NearbyUser, Group } from '../../../types';

interface ProximityState {
  nearbyUsers: NearbyUser[];
  groupSuggestion: Group | null;
  isScanning: boolean;
  lastScanAt: number | null;
  currentLat: number | null;
  currentLng: number | null;

  setNearbyUsers: (users: NearbyUser[]) => void;
  setGroupSuggestion: (group: Group | null) => void;
  setIsScanning: (scanning: boolean) => void;
  setLocation: (lat: number, lng: number) => void;
  dismissGroupSuggestion: () => void;
}

export const useProximityStore = create<ProximityState>()(
  immer((set) => ({
    nearbyUsers: [],
    groupSuggestion: null,
    isScanning: false,
    lastScanAt: null,
    currentLat: null,
    currentLng: null,

    setNearbyUsers: (users) =>
      set((state) => {
        state.nearbyUsers = users;
        state.lastScanAt = Date.now();
      }),

    setGroupSuggestion: (group) =>
      set((state) => {
        state.groupSuggestion = group;
      }),

    setIsScanning: (scanning) =>
      set((state) => {
        state.isScanning = scanning;
      }),

    setLocation: (lat, lng) =>
      set((state) => {
        state.currentLat = lat;
        state.currentLng = lng;
      }),

    dismissGroupSuggestion: () =>
      set((state) => {
        state.groupSuggestion = null;
      }),
  }))
);
