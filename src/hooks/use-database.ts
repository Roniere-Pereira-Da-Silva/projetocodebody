'use client';

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type Dispatch,
  type SetStateAction,
} from 'react';

/**
 * Hook para lidar com o Banco de Dados SQLite (Desktop)
 * com fallback para LocalStorage (Web/Dev) e sincronização com Google Drive.
 * StrictMode-safe: evita efeitos colaterais dentro de updaters do React.
 */
function useDatabase<T>(
  key: string,
  initialValue: T
): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);
  const [loading, setLoading] = useState(true);
  const valueRef = useRef<T>(initialValue);

  useEffect(() => {
    valueRef.current = storedValue;
  }, [storedValue]);

  // Carregar dados inicialmente
  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        if (typeof window !== 'undefined' && (window as unknown as { api?: { dbGet: (k: string) => Promise<T | null> } }).api) {
          const value = await (window as unknown as { api: { dbGet: (k: string) => Promise<T | null> } }).api.dbGet(key);
          if (active && value !== null) {
            valueRef.current = value;
            setStoredValue(value);
          }
        } else if (typeof window !== 'undefined') {
          const item = window.localStorage.getItem(key);
          if (active && item) {
            const parsed = JSON.parse(item) as T;
            valueRef.current = parsed;
            setStoredValue(parsed);
          }
        }
      } catch (error) {
        console.error(`[useDatabase] Falha ao carregar "${key}":`, error);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [key]);

  const setValue: Dispatch<SetStateAction<T>> = useCallback(
    (value: SetStateAction<T>) => {
      const nextValue =
        value instanceof Function ? value(valueRef.current) : value;

      valueRef.current = nextValue;
      setStoredValue(nextValue);

      if (typeof window !== 'undefined') {
        try {
          const win = window as unknown as {
            api?: { dbSet: (k: string, v: T) => void };
          };
          if (win.api) {
            win.api.dbSet(key, nextValue);
          } else {
            window.localStorage.setItem(key, JSON.stringify(nextValue));
          }

          window.dispatchEvent(
            new CustomEvent('db-update', {
              detail: { key, value: nextValue },
            })
          );
        } catch (error) {
          console.error(`[useDatabase] Falha ao salvar "${key}":`, error);
        }
      }
    },
    [key]
  );

  // Ouvir atualizações de outras instâncias ou restauração do Google Drive
  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ key?: string; value?: T }>).detail;
      if (detail && detail.key === key && detail.value !== undefined) {
        valueRef.current = detail.value;
        setStoredValue(detail.value);
      }
    };

    window.addEventListener('db-update', handleUpdate);
    return () => window.removeEventListener('db-update', handleUpdate);
  }, [key]);

  return [storedValue, setValue, loading];
}

export default useDatabase;