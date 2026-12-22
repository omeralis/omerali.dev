"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { setThemePreference, subscribeTheme } from "@/lib/theme";
import { messages, sectionIds, type Locale } from "@/lib/i18n";
export function LanguageSwitch({ locale }: { locale: Locale }) {
 const pathname = usePathname(); const next = locale === "en" ? "ar" : "en";
 const target = pathname.replace(/^\/(en|ar)(?=\/|$)/, `/${next}`);
 return <a className="control" href={target} lang={next} hrefLang={next} onClick={event => {
   const alternate = pathname.includes("/projects/") ? document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${next}"]`) : null;
   const localizedTarget = alternate ? new URL(alternate.href).pathname : pathname.includes("/projects/") ? `/${next}/projects` : target;
   event.currentTarget.href = `${localizedTarget}${window.location.search}${window.location.hash}`;
 }}>{next === "ar" ? "العربية" : "English"}</a>;
}
export function ThemeToggle({ locale }: { locale: Locale }) {
 useEffect(() => subscribeTheme(() => {}), []);
 const toggle = () => {
   const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
   // Choosing what the device already uses hands control back to the device.
   setThemePreference(matchMedia("(prefers-color-scheme: dark)").matches === (next === "dark") ? "system" : next);
 };
 // Both icons are rendered and CSS shows the current theme's, so the first paint is right before scripts load.
 return <button type="button" className="control theme-toggle" aria-label={messages[locale].theme} title={messages[locale].theme} onClick={toggle}><svg className="theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg><svg className="theme-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/></svg></button>;
}
export function Navigation({ locale }: { locale: Locale }) {
 const [open, setOpen] = useState(false);
 const [section, setSection] = useState("home");
 const pathname = usePathname(), toggle = useRef<HTMLButtonElement>(null);
 const isProject = pathname.includes("/projects");
 useEffect(() => {
   let frame = 0;
   const update = () => {
     const sections = sectionIds.map(id => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
     const active = [...sections].reverse().find(el => el.getBoundingClientRect().top <= 160);
     const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
     setSection(atEnd ? sections.at(-1)?.id || "home" : active?.id || "home");
   };
   const scroll = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
   scroll(); window.addEventListener("scroll", scroll, { passive: true }); window.addEventListener("resize", scroll);
   return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", scroll); window.removeEventListener("resize", scroll); };
 }, [pathname]);
 useEffect(() => {
   if (!open) return;
   const close = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); } };
   const outside = (event: PointerEvent) => { if (event.target instanceof Element && !event.target.closest(".navigation,.menu-toggle")) setOpen(false); };
   document.addEventListener("keydown", close); document.addEventListener("pointerdown", outside);
   return () => { document.removeEventListener("keydown", close); document.removeEventListener("pointerdown", outside); };
 }, [open]);
 return <><button ref={toggle} className="control menu-toggle" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(value => !value)}><span aria-hidden="true">{open ? "×" : "☰"}</span><span className="sr-only">{messages[locale].menu}</span></button><nav id="main-nav" aria-label={messages[locale].menu} className={open ? "navigation is-open" : "navigation"}>{sectionIds.map((id, index) => <Link key={id} href={`/${locale}#${id}`} aria-current={(isProject ? id === "projects" : section === id) ? "location" : undefined} onClick={() => setOpen(false)}>{messages[locale].nav[index]}</Link>)}</nav></>;
}
