import { useEffect, useRef } from 'react';
import { socket } from '../services/socket.js';

/** Calls `refresh` when data changes on the server, after reconnecting, and every 30 s as a safety net. */
export function useLive(topics, refresh) {
  const latest = useRef(refresh);
  latest.current = refresh;
  const key = topics.join(',');
  useEffect(() => {
    let timer;
    const run = () => { clearTimeout(timer); timer = setTimeout(() => latest.current(), 250); };
    const changed = ({ topic }) => key.split(',').includes(topic) && run();
    socket.on('changed', changed);
    socket.on('connect', run);
    const poll = setInterval(run, 30000);
    return () => { socket.off('changed', changed); socket.off('connect', run); clearInterval(poll); clearTimeout(timer); };
  }, [key]);
}
