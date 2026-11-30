'use client';
import type { ReactNode } from 'react';
import ClickSpark from '@/components/reactbits/ClickSpark';
// React Bits ClickSpark: little red sparks on every click.
export function Sparks({ children }: { children: ReactNode }) {
  return <ClickSpark sparkColor={['#ff4757', '#ffb3ba']} sparkCount={8} sparkRadius={18} className="flex flex-1 flex-col">{children}</ClickSpark>;
}
