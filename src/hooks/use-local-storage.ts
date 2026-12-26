'use client';

import {
  useState,
  useEffect,
  useRef,
  Dispatch,
  SetStateAction,
  useCallback,
} from 'react';

/**
 * Hook de persistência Web.
 * Salva os dados no navegador (LocalStorage) com sincronização entre componentes
 * e segurança para React 18 StrictMode.
 */
function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, Dispatch<SetStateAction<T>>] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);
  const valueRef = useRef<T>(initialValue);

  useEffect(() => {
    valueRef.current = storedValue;
  }, [storedValue]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const item = window.localStorage.getItem(key);
        if (item) {
          const parsed = JSON.parse(item) as T;
          valueRef.current = parsed;
          setStoredValue(parsed);
        }
      } catch (error) {
        console.error('Erro ao ler LocalStorage:', error);
      }
    }
  }, [key]);

  const setValue: Dispatch<SetStateAction<T>> = useCallback(
    (value: SetStateAction<T>) => {
      try {
        const valueToStore =
          value instanceof Function ? value(valueRef.current) : value;
        valueRef.current = valueToStore;
        setStoredValue(valueToStore);

        if (typeof window !== 'undefined') {
          window.localStorage.setItem(key, JSON.stringify(valueToStore));
          window.dispatchEvent(
            new CustomEvent('local-storage-update', {
              detail: { key, value: valueToStore },
            })
          );
        }
      } catch (error) {
        console.error('Erro ao salvar no LocalStorage:', error);
      }
    },
    [key]
  );

  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ key?: string; value?: T }>).detail;
      if (detail && detail.key === key && detail.value !== undefined) {
        valueRef.current = detail.value;
        setStoredValue(detail.value);
      }
    };
    window.addEventListener('local-storage-update', handleUpdate);
    return () =>
      window.removeEventListener('local-storage-update', handleUpdate);
  }, [key]);

  return [storedValue, setValue];
}

export default useLocalStorage;
