'use client';

import Link from 'next/link';
import {createContext, use, useMemo, useState} from 'react';
import {Theme} from '@astryxdesign/core/theme';
import {LinkProvider} from '@astryxdesign/core/Link';
import {themes, defaultThemeSlug} from '../astryx-themes';

export type ColorMode = 'system' | 'light' | 'dark';

type ColorModeContextValue = {
  mode: ColorMode;
  setMode: (mode: ColorMode) => void;
  themeSlug: typeof defaultThemeSlug;
};

const ColorModeContext = createContext<ColorModeContextValue | null>(null);

export function useColorMode(): ColorModeContextValue {
  const ctx = use(ColorModeContext);
  if (!ctx) {
    throw new Error('useColorMode must be used within Providers');
  }
  return ctx;
}

export function Providers({children}: {children: React.ReactNode}) {
  const [mode, setMode] = useState<ColorMode>('system');
  const value = useMemo(
    () => ({mode, setMode, themeSlug: defaultThemeSlug}),
    [mode],
  );

  return (
    <ColorModeContext value={value}>
      <Theme theme={themes[defaultThemeSlug]} mode={mode}>
        <LinkProvider component={Link}>{children}</LinkProvider>
      </Theme>
    </ColorModeContext>
  );
}
