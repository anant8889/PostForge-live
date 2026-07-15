import { useCallback, useEffect, useRef } from 'react';

// Returns a stable debounced version of `fn`; also flushes/cancels
// pending calls on unmount so autosave never fires against an
// unmounted composer.
export default function useDebouncedCallback(fn, delayMs) {
  const fnRef = useRef(fn);
  const timerRef = useRef(null);

  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return useCallback(
    (...args) => {
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => fnRef.current(...args), delayMs);
    },
    [delayMs]
  );
}
