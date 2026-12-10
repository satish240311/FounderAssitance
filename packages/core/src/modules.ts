// Area C (modules): data the module tools produce about a founder.
import type { FactValue } from './rules';

export type CheckStatus = 'clear' | 'warn' | 'conflict' | 'unknown';
export interface CheckResult {
  id: 'dpma' | 'euipo' | 'register' | 'domains';
  label: string;
  status: CheckStatus;
  detail: string;
}
/** users/{uid}/nameChecks/latest, written only by the checkName function. */
export interface NameCheck {
  name: string;
  checkedAt: string; // ISO timestamp
  results: CheckResult[];
}

/**
 * users/{uid}/facts/{moduleId}: facts a module reports about the founder, e.g. idea: { interviewsLogged: 6 }.
 * Rules see them as "<moduleId>.<name>" ("idea.interviewsLogged"), so modules can't clash with each
 * other or with profile facts, and a module can feed the plan without changes to the engine.
 */
export type ModuleFacts = Record<string, Record<string, FactValue>>;

/** Module facts rules may use, offered in the rule editor. Add a fact here when a module starts writing it. */
export const MODULE_FACT_NAMES: string[] = [];
