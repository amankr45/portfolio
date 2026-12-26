import { useEffect, useMemo } from 'react';

/**
 * Deeply compares two plain form values, treating numeric values and
 * their non-empty numeric string equivalents (from <input type="number">)
 * as equal so editing 0 -> 1 -> 0 cleanly returns to a non-dirty state.
 */
export function areValuesEqual(a, b) {
  if (Object.is(a, b)) return true;

  if (
    (typeof a === 'number' &&
      typeof b === 'string' &&
      b.trim() !== '' &&
      Number(b) === a) ||
    (typeof b === 'number' &&
      typeof a === 'string' &&
      a.trim() !== '' &&
      Number(a) === b)
  ) {
    return true;
  }

  if (a == null || b == null) return false;
  if (typeof a !== 'object' || typeof b !== 'object') return false;

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i += 1) {
      if (!areValuesEqual(a[i], b[i])) return false;
    }
    return true;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;

  for (let i = 0; i < keysA.length; i += 1) {
    const key = keysA[i];
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!areValuesEqual(a[key], b[key])) return false;
  }

  return true;
}

/**
 * Tracks whether an editor's current state differs from its last loaded or
 * saved baseline, registers a window `beforeunload` warning while dirty,
 * and reports dirty state upward via `onDirtyChange`.
 */
export default function useUnsavedChanges(
  current,
  baseline,
  { enabled = true, onDirtyChange } = {}
) {
  const isDirty = useMemo(() => {
    if (!enabled) return false;
    return !areValuesEqual(current, baseline);
  }, [current, baseline, enabled]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  useEffect(() => {
    if (!isDirty) return undefined;

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  return isDirty;
}
