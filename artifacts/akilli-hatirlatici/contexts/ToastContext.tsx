import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';

type ToastState = {
  message: string;
  onUndo: () => void;
} | null;

type ToastCtx = {
  showToast: (message: string, onUndo: () => void, durationMs?: number) => void;
  dismissToast: () => void;
};

const ToastContext = createContext<ToastCtx>({ showToast: () => {}, dismissToast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() =>
      setToast(null),
    );
  }, [opacity]);

  const showToast = useCallback(
    (message: string, onUndo: () => void, durationMs = 4000) => {
      if (autoTimer.current) clearTimeout(autoTimer.current);
      setToast({ message, onUndo });
      opacity.setValue(0);
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }).start();
      autoTimer.current = setTimeout(dismiss, durationMs);
    },
    [opacity, dismiss],
  );

  const handleUndo = useCallback(() => {
    if (autoTimer.current) clearTimeout(autoTimer.current);
    toast?.onUndo();
    dismiss();
  }, [toast, dismiss]);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast: dismiss }}>
      {children}
      {toast && <Toast opacity={opacity} message={toast.message} onUndo={handleUndo} />}
    </ToastContext.Provider>
  );
}

function Toast({
  opacity,
  message,
  onUndo,
}: {
  opacity: Animated.Value;
  message: string;
  onUndo: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.container,
        { bottom: insets.bottom + 80, opacity },
      ]}
    >
      <View style={[styles.toast, { backgroundColor: colors.foreground }]}>
        <Text style={[styles.message, { color: colors.background }]} numberOfLines={1}>
          {message}
        </Text>
        <Pressable onPress={onUndo} hitSlop={10}>
          <Text style={[styles.undo, { color: colors.primary }]}>Geri Al</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'stretch',
    zIndex: 9999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  message: { fontSize: 14, fontWeight: '600', flex: 1, marginRight: 12 },
  undo: { fontSize: 14, fontWeight: '800' },
});
