import type { CSSProperties, ReactNode } from "react";
import type { Locale } from "@/lib/i18n";

const K = ({ children }: { children: ReactNode }) => <span className="code-keyword">{children}</span>;
const S = ({ children }: { children: ReactNode }) => <span className="code-string">&quot;<bdi>{children}</bdi>&quot;</span>;
const F = ({ children }: { children: ReactNode }) => <span className="code-name">{children}</span>;

// A laptop drawn in CSS. The code on its screen introduces the site owner with CMS facts.
export function Laptop({ name, role, since, stack, locale }: { name: string; role: string; since: string; stack: string[]; locale: Locale }) {
  const rows = [stack.slice(0, 3), stack.slice(3, 6)].filter(row => row.length);
  const lines: ReactNode[] = [
    <><K>const</K> <F>engineer</F> = {"{"}</>,
    <>{"  "}name: <S>{name}</S>,</>,
    <>{"  "}role: <S>{role}</S>,</>,
    <>{"  "}since: <span className="code-number">{since}</span>,</>,
    ...(rows.length ? [
      <>{"  "}stack: [</>,
      ...rows.map(row => <>{"    "}{row.map(item => <span key={item}><S>{item}</S>, </span>)}</>),
      <>{"  "}],</>,
    ] : []),
    <>{"};"}</>,
    null,
    <><K>export function</K> <F>build</F>(idea: Idea) {"{"}</>,
    <>{"  "}<K>return</K> engineer.<F>ship</F>(idea);</>,
    <>{"}"}</>,
  ];
  return <figure className="laptop" role="img" aria-label={locale === "ar" ? "لابتوب يعرض محرر أكواد" : "Laptop showing a code editor"}>
    <div className="laptop-screen" dir="ltr" aria-hidden="true">
      <div className="editor-bar"><i/><i/><i/><span>engineer.ts</span></div>
      <pre>{lines.map((line, index) => <code key={index} style={{ "--line": index } as CSSProperties}><span className="code-line">{index + 1}</span>{line}{index === lines.length - 1 && <span className="code-caret"/>}</code>)}</pre>
    </div>
    <div className="laptop-base" aria-hidden="true"/>
  </figure>;
}
