import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

export const claudeTheme = defineTheme({
  name: 'claude',
  extends: neutralTheme,

  typography: {
    scale: {base: 14, ratio: 1.2},
    body: {
      family: 'Figtree',
      fallbacks:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
    },
    heading: {
      family: 'Newsreader',
      fallbacks:
        'Georgia, "Times New Roman", "Songti SC", "Noto Serif SC", serif',
      weights: {1: 'normal', 2: 'normal', 3: 'semibold', 4: 'semibold'},
    },
    code: {
      family: 'ui-monospace',
      fallbacks:
        '"SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    },
  },

  tokens: {
    // Claude warm parchment surfaces (light) / deep charcoal slate (dark)
    '--color-background-body': ['#FAF9F5', '#1C1B19'],
    '--color-background-surface': ['#F4F2EC', '#242320'],
    '--color-background-card': ['#FFFFFF', '#2A2926'],
    '--color-background-popover': ['#FFFFFF', '#2E2D29'],
    '--color-background-muted': ['#EFECE4', '#31302C'],

    // Claude terracotta coral accent
    '--color-accent': ['#C96442', '#D97757'],
    '--color-accent-muted': ['#C9644221', '#D977572E'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
    '--color-text-accent': ['#B85432', '#E58A6C'],
    '--color-icon-accent': ['#C96442', '#D97757'],

    // Warm stone text & borders
    '--color-text-primary': ['#1A1917', '#ECEAE3'],
    '--color-text-secondary': ['#6B675E', '#A8A49B'],
    '--color-text-disabled': ['#A7A297', '#6E6B63'],
    '--color-icon-primary': ['#1A1917', '#ECEAE3'],
    '--color-icon-secondary': ['#6B675E', '#A8A49B'],
    '--color-border': ['#E6E2D8', '#383631'],
    '--color-border-emphasized': ['#D2CDC0', '#4D4A43'],
    '--color-overlay-hover': ['#1A19170D', '#FFFFFF0D'],
    '--color-overlay-pressed': ['#1A191718', '#FFFFFF18'],
  },
});
