import { useEffect } from 'react';

import { playClockBeat } from '@/lib/sounds';

/**
 * An old clock's tick-tock, on each second boundary (in step with useNow(1000) displays), while `active`.
 * Stops by itself after `maxTicks` so it never becomes background noise. Respects the phone's silent switch.
 */
export function useClockTick(active: boolean, maxTicks = Infinity) {
  useEffect(() => {
    if (!active) return;
    let count = 0;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        playClockBeat(count);
        count += 1;
        if (count < maxTicks) schedule();
      }, 1000 - (Date.now() % 1000));
    };
    schedule();
    return () => clearTimeout(timer);
  }, [active, maxTicks]);
}
