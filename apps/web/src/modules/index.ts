// Area C (modules): every module, in menu order. main.tsx (routes), the header (menu) and the
// home screen (tiles) read this list, so adding a module only touches src/modules/.
import { company } from './company';
import { funding } from './funding';
import { idea } from './idea';
import type { ModuleDef } from './registry';

export type { ModuleDef } from './registry';
export const MODULES: ModuleDef[] = [idea, funding, company];
