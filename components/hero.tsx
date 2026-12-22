import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { HeroContent } from "@/lib/content/home";
import { formatExperience } from "@/lib/experience";
import { publicIdentity } from "@/lib/public-identity";
import { Icon } from "./icon";
import { Laptop } from "./laptop";

export function Hero({ content, locale, careerStart, name, role, stack }: { content: HeroContent; locale: Locale; careerStart: string; name: string; role: string; stack: string[] }) {
  return <section id="home" className="hero" aria-labelledby="hero-heading">
    <div className="hero-copy">
      <p className="hero-identity">{content.identity}</p>
      <h1 id="hero-heading">{content.headline.map((line, index) => <span key={`${index}-${line}`}>{line}{index === 0 && " "}</span>)}</h1>
      <p className="hero-intro">{content.introduction}</p>
      <div className="hero-actions">
        <Link className="button primary" href={`/${locale}/projects`}>{content.actions.projects}</Link>
        <a className="button on-deep" href="#contact">{content.actions.contact}</a>
      </div>
      <div className="secondary-links">
        {content.links.linkedin && <a href={content.links.linkedin} target="_blank" rel="noopener noreferrer"><Icon name="linkedin"/>LinkedIn</a>}
        <a href={publicIdentity.github} target="_blank" rel="noopener noreferrer"><Icon name="github"/>GitHub</a>
        <a href={content.links.resume || publicIdentity.resume} download target="_blank" rel="noopener noreferrer"><Icon name="download"/>{locale === "ar" ? "السيرة الذاتية" : "Download CV"}</a>
      </div>
    </div>
    <Laptop name={name} role={role} since={careerStart.slice(0, 4)} stack={stack} locale={locale}/>
    <dl className="facts">
      <div><dt>{content.metrics.since}</dt><dd><time dateTime={careerStart}>{content.metrics.start}</time></dd></div>
      <div><dt>{content.metrics.experience}</dt><dd><bdi>{formatExperience(locale, `${careerStart}-01`)}</bdi></dd></div>
      <div><dt>{content.metrics.based}</dt><dd>{content.metrics.location}</dd></div>
    </dl>
  </section>;
}
