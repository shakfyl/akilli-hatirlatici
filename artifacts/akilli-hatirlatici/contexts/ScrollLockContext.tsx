import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

type Ctx = {
  scrollEnabled: boolean;
  lockScroll: () => void;
  unlockScroll: () => void;
};

const ScrollLockContext = createContext<Ctx>({
  scrollEnabled: true,
  lockScroll: () => {},
  unlockScroll: () => {},
});

export function ScrollLockProvider({ children }: { children: React.ReactNode }) {
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const lockCount = useRef(0);

  const lockScroll = useCallback(() => {
    lockCount.current += 1;
    setScrollEnabled(false);
  }, []);

  const unlockScroll = useCallback(() => {
    lockCount.current = Math.max(0, lockCount.current - 1);
    if (lockCount.current === 0) setScrollEnabled(true);
  }, []);

  return (
    <ScrollLockContext.Provider value={{ scrollEnabled, lockScroll, unlockScroll }}>
      {children}
    </ScrollLockContext.Provider>
  );
}

export function useScrollLock() {
  return useContext(ScrollLockContext);
}
