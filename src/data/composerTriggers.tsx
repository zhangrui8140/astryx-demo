'use client';

import {
  createStaticSource,
  TypeaheadItem,
  type SearchableItem,
} from '@astryxdesign/core/Typeahead';
import type {ChatComposerTrigger} from '@astryxdesign/core/Chat';

export const MENTION_ITEMS: SearchableItem<{role: string}>[] = [
  {id: 'agent', label: 'Agent', auxiliaryData: {role: 'Astryx UI Assistant'}},
  {id: 'tokens', label: 'Tokens', auxiliaryData: {role: 'Design Token Guide'}},
  {
    id: 'templates',
    label: 'Templates',
    auxiliaryData: {role: 'Page & Block Kit'},
  },
];

export const COMMAND_ITEMS: SearchableItem<{description: string}>[] = [
  {
    id: 'build',
    label: 'build',
    auxiliaryData: {description: 'Suggest a template, blocks, and components'},
  },
  {
    id: 'template',
    label: 'template',
    auxiliaryData: {description: 'Scaffold a page or block template'},
  },
  {
    id: 'theme',
    label: 'theme',
    auxiliaryData: {description: 'Add or switch an Astryx theme'},
  },
  {
    id: 'component',
    label: 'component',
    auxiliaryData: {description: 'Inspect props and usage for a component'},
  },
];

export const mentionTrigger: ChatComposerTrigger = {
  character: '@',
  searchSource: createStaticSource(MENTION_ITEMS),
  renderItem: item => (
    <TypeaheadItem
      item={item}
      description={(item.auxiliaryData as {role: string})?.role}
    />
  ),
  onSelect: item => ({
    value: `@${item.id}`,
    label: `@${item.label}`,
    variant: 'blue',
  }),
};

export const commandTrigger: ChatComposerTrigger = {
  character: '/',
  searchSource: createStaticSource(COMMAND_ITEMS),
  renderItem: item => (
    <TypeaheadItem
      item={item}
      description={(item.auxiliaryData as {description: string})?.description}
    />
  ),
  onSelect: item => ({
    value: `/${item.label}`,
    label: `/${item.label}`,
    variant: 'yellow',
  }),
};

export const composerTriggers: ChatComposerTrigger[] = [
  mentionTrigger,
  commandTrigger,
];

export const MENTION_TOKENS = [
  {value: '@agent', label: '@Agent', variant: 'blue' as const},
  {value: '@tokens', label: '@Tokens', variant: 'blue' as const},
  {value: '@templates', label: '@Templates', variant: 'blue' as const},
  {value: '/build', label: '/build', variant: 'yellow' as const},
  {value: '/template', label: '/template', variant: 'yellow' as const},
  {value: '/theme', label: '/theme', variant: 'yellow' as const},
  {value: '/component', label: '/component', variant: 'yellow' as const},
];
