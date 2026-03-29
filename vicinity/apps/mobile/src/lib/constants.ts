export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3000';
export const WS_URL = process.env.EXPO_PUBLIC_WS_URL ?? 'ws://localhost:3000/ws/signal';

export const SCAN_RADIUS_M = 500;
export const GROUP_RADIUS_M = 50;
export const GROUP_MIN_USERS = 3;
export const SCAN_INTERVAL_MS = 3000;
