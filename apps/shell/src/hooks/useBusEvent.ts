import { useEffect, useRef } from 'react';
import type { EventMap, EventName } from '@novamarket/contracts';
import { bus } from '../infrastructure/platform';

/** Suscribe un componente React a un evento del bus y se desuscribe al desmontar. */
export function useBusEvent<K extends EventName>(type: K, handler: (payload: EventMap[K]) => void) {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => bus.subscribe(type, (payload) => handlerRef.current(payload)), [type]);
}
