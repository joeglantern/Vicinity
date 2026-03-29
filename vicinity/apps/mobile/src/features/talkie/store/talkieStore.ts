import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

interface TalkieState {
  isRecording: boolean;
  isReceiving: boolean;
  activePeerUserId: string | null;
  receivingFromUserId: string | null;

  setIsRecording: (recording: boolean) => void;
  setIsReceiving: (receiving: boolean, fromUserId?: string) => void;
  setActivePeer: (userId: string | null) => void;
}

export const useTalkieStore = create<TalkieState>()(
  immer((set) => ({
    isRecording: false,
    isReceiving: false,
    activePeerUserId: null,
    receivingFromUserId: null,

    setIsRecording: (recording) =>
      set((state) => {
        state.isRecording = recording;
      }),

    setIsReceiving: (receiving, fromUserId) =>
      set((state) => {
        state.isReceiving = receiving;
        state.receivingFromUserId = receiving ? (fromUserId ?? null) : null;
      }),

    setActivePeer: (userId) =>
      set((state) => {
        state.activePeerUserId = userId;
      }),
  }))
);
