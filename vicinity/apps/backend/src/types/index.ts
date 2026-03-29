export interface User {
  id: string;
  username: string;
  avatar_url: string | null;
  is_online: boolean;
  created_at: string;
}

export interface Location {
  user_id: string;
  coords: { type: 'Point'; coordinates: [number, number] };
  updated_at: string;
}

export interface Group {
  id: string;
  name: string;
  center: { type: 'Point'; coordinates: [number, number] } | null;
  radius_m: number;
  is_active: boolean;
  created_at: string;
}

export interface GroupMember {
  group_id: string;
  user_id: string;
  joined_at: string;
}

export enum WSMessageType {
  PTT_START = 'PTT_START',
  PTT_STOP = 'PTT_STOP',
  AUDIO_CHUNK = 'AUDIO_CHUNK',
  PING = 'PING',
  PONG = 'PONG',
  USER_ONLINE = 'USER_ONLINE',
  USER_OFFLINE = 'USER_OFFLINE',
}

export interface WSMessage {
  type: WSMessageType;
  fromUserId?: string;
  toUserId?: string;
  data?: string;
}
