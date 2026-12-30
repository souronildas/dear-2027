import { useEffect, useState } from 'react';

export interface CountdownState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPastMidnight: boolean;
  totalMsRemaining: number;
  timeZone: string;
}

function getTargetTimestamp(): number {
  // January 1, 2027 00:00:00 in the visitor's local timezone
  return new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
}

function computeCountdown(): CountdownState {
  const now = Date.now();
  const target = getTargetTimestamp();
  const diff = target - now;
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';

  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isPastMidnight: true,
      totalMsRemaining: 0,
      timeZone,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    isPastMidnight: false,
    totalMsRemaining: diff,
    timeZone,
  };
}

export function useCountdown(): CountdownState {
  const [state, setState] = useState<CountdownState>(() => computeCountdown());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setState(computeCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return state;
}
