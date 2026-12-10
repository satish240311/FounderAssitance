import type { StageId } from '@fast-start/core';
import type { ComponentType } from 'react';

/** One module: a tool with its own page and menu item. */
export interface ModuleDef {
  id: string;
  path: string;
  /** Menu label. */
  label: string;
  /** Plan items of these stages appear on the module's page. */
  stages: StageId[];
  title: string;
  /** One line under the page title. */
  text: string;
  Page: ComponentType;
}
