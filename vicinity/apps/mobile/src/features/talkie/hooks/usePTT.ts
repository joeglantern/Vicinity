import { useEffect, useCallback } from 'react';
import { useAudioRecorder, useAudioPlayer, AudioModule, RecordingPresets } from 'expo-audio';
import { wsManager } from '../../../lib/websocket';
import { WSMessageType, type WSMessage } from '../../../types';
import { useTalkieStore } from '../store/talkieStore';

export function usePTT(localUserId: string, peerUserId: string) {
  const { setIsRecording, setIsReceiving } = useTalkieStore();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const player = useAudioPlayer(null);

  useEffect(() => {
    const unsubStart = wsManager.onMessage(WSMessageType.PTT_START, (msg: WSMessage) => {
      if (msg.fromUserId === peerUserId) {
        setIsReceiving(true, peerUserId);
      }
    });

    const unsubStop = wsManager.onMessage(WSMessageType.PTT_STOP, (msg: WSMessage) => {
      if (msg.fromUserId === peerUserId) {
        setIsReceiving(false);
      }
    });

    const unsubChunk = wsManager.onMessage(WSMessageType.AUDIO_CHUNK, (msg: WSMessage) => {
      if (msg.fromUserId !== peerUserId || !msg.data) return;
      try {
        player.replace({ uri: `data:audio/mp4;base64,${msg.data}` });
        player.play();
      } catch (err) {
        console.warn('[PTT] Failed to play audio chunk:', err);
      }
    });

    return () => {
      unsubStart();
      unsubStop();
      unsubChunk();
      player.remove();
    };
  }, [peerUserId]);

  const startRecording = useCallback(async () => {
    try {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      if (!granted) {
        console.warn('[PTT] Microphone permission denied');
        return;
      }

      await AudioModule.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      await recorder.record();
      setIsRecording(true);

      wsManager.send({
        type: WSMessageType.PTT_START,
        fromUserId: localUserId,
        toUserId: peerUserId,
      });
    } catch (err) {
      console.error('[PTT] Start recording failed:', err);
    }
  }, [localUserId, peerUserId]);

  const stopRecording = useCallback(async () => {
    if (!recorder.isRecording) return;

    try {
      await recorder.stop();
      const uri = recorder.uri;
      setIsRecording(false);

      wsManager.send({
        type: WSMessageType.PTT_STOP,
        fromUserId: localUserId,
        toUserId: peerUserId,
      });

      if (uri) {
        const response = await fetch(uri);
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = (reader.result as string).split(',')[1];
          wsManager.send({
            type: WSMessageType.AUDIO_CHUNK,
            fromUserId: localUserId,
            toUserId: peerUserId,
            data: base64,
          });
        };
        reader.readAsDataURL(blob);
      }
    } catch (err) {
      console.error('[PTT] Stop recording failed:', err);
    }
  }, [localUserId, peerUserId]);

  return { startRecording, stopRecording };
}
