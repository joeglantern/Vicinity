import React, { useEffect } from 'react';
import { View, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { UserAvatar } from './UserAvatar';
import { useProximityStore } from '../store/proximityStore';
import { SCAN_RADIUS_M } from '../../../lib/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CANVAS_SIZE = SCREEN_WIDTH * 0.8;
const CENTER = CANVAS_SIZE / 2;
const RADAR_RADIUS = CANVAS_SIZE / 2 - 16;

export function RadarCanvas() {
  const { nearbyUsers } = useProximityStore();
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 3000, easing: Easing.linear }),
      -1,
      false
    );
    return () => cancelAnimation(rotation);
  }, []);

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <View
      style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}
      className="relative items-center justify-center"
    >
      {/* Radar rings */}
      {[0.25, 0.5, 0.75, 1].map((scale) => (
        <View
          key={scale}
          style={{
            position: 'absolute',
            width: RADAR_RADIUS * 2 * scale,
            height: RADAR_RADIUS * 2 * scale,
            borderRadius: RADAR_RADIUS * scale,
          }}
          className="border border-border opacity-40"
        />
      ))}

      {/* Sweep line */}
      <Animated.View
        style={[{ position: 'absolute', width: CANVAS_SIZE, height: CANVAS_SIZE }, sweepStyle]}
      >
        <View
          style={{
            position: 'absolute',
            top: CENTER,
            left: CENTER,
            width: RADAR_RADIUS,
            height: 2,
            transformOrigin: 'left center',
          }}
          className="bg-accent opacity-60"
        />
        {/* Sweep gradient wedge effect */}
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: CANVAS_SIZE,
            height: CANVAS_SIZE,
            borderRadius: CANVAS_SIZE / 2,
            backgroundColor: '#1D9BF0',
            opacity: 0.06,
            clipPath: `polygon(50% 50%, 50% 0%, 70% 0%)`,
          }}
        />
      </Animated.View>

      {/* Center dot (self) */}
      <View className="absolute w-3 h-3 rounded-full bg-accent" />

      {/* Nearby user blips */}
      {nearbyUsers.map((user) => {
        const bearingRad = (user.bearing_deg * Math.PI) / 180;
        const normalizedDist = Math.min(user.distance_m / SCAN_RADIUS_M, 1);
        const x = CENTER + normalizedDist * RADAR_RADIUS * Math.sin(bearingRad);
        const y = CENTER - normalizedDist * RADAR_RADIUS * Math.cos(bearingRad);
        const avatarSize = 28;

        return (
          <View
            key={user.id}
            style={{
              position: 'absolute',
              left: x - avatarSize / 2,
              top: y - avatarSize / 2,
            }}
          >
            <UserAvatar
              avatarUrl={user.avatar_url}
              username={user.username}
              isOnline={user.is_online}
              size={avatarSize}
            />
          </View>
        );
      })}
    </View>
  );
}
