import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  type DocumentData,
  type Query,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { auth, db } from './firebase';

/** undefined while Firebase restores the session, null when signed out. */
export function useUser(): User | null | undefined {
  const [user, setUser] = useState<User | null | undefined>(auth.currentUser ?? undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  return user;
}

export type Live<T> = { data: T; loading: boolean; error: Error | null };

/** Live document. Pass null as path to skip. */
export function useDoc<T>(path: string | null): Live<T | null> {
  const [state, setState] = useState<Live<T | null>>({ data: null, loading: !!path, error: null });
  useEffect(() => {
    if (!path) return setState({ data: null, loading: false, error: null });
    setState((s) => ({ ...s, loading: true }));
    return onSnapshot(
      doc(db, path),
      (snap) => setState({ data: snap.exists() ? (snap.data() as T) : null, loading: false, error: null }),
      (error) => setState({ data: null, loading: false, error }),
    );
  }, [path]);
  return state;
}

/** Live collection as an id -> data map. Pass null as path to skip. */
export function useCollection<T>(path: string | null, query?: (q: Query<DocumentData>) => Query<DocumentData>): Live<Record<string, T>> {
  const [state, setState] = useState<Live<Record<string, T>>>({ data: {}, loading: !!path, error: null });
  useEffect(() => {
    if (!path) return setState({ data: {}, loading: false, error: null });
    setState((s) => ({ ...s, loading: true }));
    const ref = collection(db, path);
    return onSnapshot(
      query ? query(ref) : ref,
      (snap) =>
        setState({
          data: Object.fromEntries(snap.docs.map((d) => [d.id, d.data() as T])),
          loading: false,
          error: null,
        }),
      (error) => setState({ data: {}, loading: false, error }),
    );
    // The query builder is expected to be stable for a given path.
  }, [path]);
  return state;
}
