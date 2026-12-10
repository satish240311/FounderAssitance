import type { Track } from '@fast-start/core';
import type { ComponentType } from 'react';

/** One module: a tool behind a tile on the home screen, with its own page and menu item. */
export interface ModuleDef {
  /** Also the namespace of the module's facts: users/{uid}/facts/{id}, read by rules as "{id}.<name>". */
  id: string;
  path: string;
  /** Menu label. */
  label: string;
  /** Plan items of this track appear on the module's page and count toward its tile. */
  track: Track;
  title: string;
  /** One line on the tile and under the page title. */
  text: string;
  Page: ComponentType;
}
