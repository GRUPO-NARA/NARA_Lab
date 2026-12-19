'use client';

import { usePathname } from 'next/navigation';
import LearningProvider from '../learning-provider';
import MotionReveal from '../motion-reveal';

/** Repete a entrada suave em cada rota de módulo ou cenário. */
export default function ModuleTemplate({ children }) {
  const pathname = usePathname();
  return (
    <>
      <noscript><style>{'.motion-enter { opacity: 1 !important; transform: none !important; }'}</style></noscript>
      <LearningProvider key={pathname}><MotionReveal onEntry>{children}</MotionReveal></LearningProvider>
    </>
  );
}
