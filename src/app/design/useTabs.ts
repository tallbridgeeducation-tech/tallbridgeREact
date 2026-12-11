import { useState, type KeyboardEvent } from 'react';

export function useTabs(ids: string[]) {
  const [selected, setSelected] = useState(ids[0]);
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = ids.indexOf(selected);
    const positions: Record<string, number> = {
      ArrowLeft: (index + ids.length - 1) % ids.length,
      ArrowRight: (index + 1) % ids.length, Home: 0, End: ids.length - 1,
    };
    if (!(event.key in positions)) return;
    event.preventDefault();
    const next = ids[positions[event.key]];
    setSelected(next);
    document.getElementById(next)?.focus();
  }
  return { selected, setSelected, onKeyDown };
}
