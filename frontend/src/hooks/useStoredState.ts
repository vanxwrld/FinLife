import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

export function useStoredState<T>(key: string, initial: T) {
  const storageKey = `finlife-v1-${key}`;
  const [value, setValueState] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  const initialRef = useRef(initial);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey)
      .then((saved) => {
        if (!active) return;
        if (saved !== null) {
          try {
            setValueState(JSON.parse(saved) as T);
          } catch {
            setValueState(initialRef.current);
          }
        }
      })
      .catch(() => {
        // Storage read error falls back to initial state
      })
      .finally(() => {
        if (active) setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [storageKey]);

  const setValue = useCallback(
    (updater: T | ((prev: T) => T)) => {
      setValueState((prev) => {
        const next = typeof updater === 'function' ? (updater as (p: T) => T)(prev) : updater;
        AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {
          // Ignore storage write failure in restricted environments
        });
        return next;
      });
    },
    [storageKey]
  );

  return [value, setValue, loaded] as const;
}
