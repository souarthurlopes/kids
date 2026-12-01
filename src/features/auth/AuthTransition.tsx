import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Platform, ViewStyle } from "react-native";
import type { AuthTheme } from "./theme";
export function useAuthMotion(quiet: boolean) {
  const [state, setState] = useState({ ready: false, reduced: true });
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (active) setState({ ready: true, reduced });
      })
      .catch(() => {
        if (active) setState({ ready: true, reduced: true });
      });
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (reduced) => setState({ ready: true, reduced }),
    );
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return { ...state, reduced: state.reduced || quiet };
}
export type MotionState = { ready: boolean; reduced: boolean };
export function AuthTransition({
  children,
  motion,
  theme,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  motion: MotionState;
  theme: AuthTheme;
  delay?: number;
  style?: ViewStyle;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!motion.ready) return;
    progress.stopAnimation();
    if (motion.reduced) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: theme.animation.duration,
      delay,
      easing: undefined,
      useNativeDriver: Platform.OS !== "web",
    });
    animation.start();
    return () => animation.stop();
  }, [progress, motion.ready, motion.reduced, delay, theme]);
  return (
    <Animated.View
      pointerEvents={motion.ready ? "auto" : "none"}
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [theme.animation.distance, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
