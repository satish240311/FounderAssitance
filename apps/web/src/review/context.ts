import type { ExpertTask } from '@fast-start/core';
import { createContext, useContext } from 'react';
import type { Me } from './data';

export type TaskRow = ExpertTask & { id: string };

export interface AdminData {
  me: Me;
  loading: boolean;
  /** Every expert task, newest first. */
  tasks: TaskRow[];
  today: string;
}
export const Ctx = createContext<AdminData | null>(null);
export function useAdmin() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAdmin outside provider');
  return v;
}
