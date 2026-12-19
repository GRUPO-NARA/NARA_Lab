'use client';

import Link from 'next/link';
import { UserRound, House, BookOpen, CircleUserRound, Info } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import './profile-menu.css';

/** Disclosure de navegação: funciona com teclado, fecha fora/Escape e não consulta dados de conta. */
export default function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef(null), trigger = useRef(null);
  const panelId = useId(); const pathname = usePathname();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    function outside(event) { if (!root.current?.contains(event.target)) setOpen(false); }
    function escape(event) { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); } }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  const links = [
    { href: '/', label: 'Início', Icon: House },
    { href: '/meu-aprendizado', label: 'Meu aprendizado', Icon: BookOpen },
    { href: '/conta', label: 'Minha conta', Icon: CircleUserRound },
    { href: '/sobre', label: 'Sobre o NARA', Icon: Info }
  ];
  return <div className="site-profile" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <button ref={trigger} type="button" className="site-profile-trigger" aria-label="Abrir menu de perfil" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(value => !value)}>
      <UserRound size={21} strokeWidth={1.7} aria-hidden="true" />
    </button>
    <div id={panelId} className="site-profile-panel" hidden={!open}>
      <span className="site-profile-caption">EXPLORE O NARA LAB</span>
      <nav aria-label="Menu de perfil">{links.map(({ href, label, Icon }) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} onClick={() => setOpen(false)}>
        <Icon size={18} strokeWidth={1.6} aria-hidden="true" /><span>{label}</span>
      </Link>)}</nav>
    </div>
  </div>;
}
