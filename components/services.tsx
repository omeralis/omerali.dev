import type { Locale } from "@/lib/i18n";
import type { ServicesContent } from "@/lib/content/career";
import { Icon } from "./icon";

export function Services({ content, locale }: { content: ServicesContent; locale: Locale }) {
  return <section id="services" className="section" aria-labelledby="services-heading">
    <div className="section-heading"><h2 id="services-heading">{content.heading}</h2><p className="section-introduction">{content.introduction}</p></div>
    <ul className="capability-list">{[...content.services].sort((a, b) => a.displayOrder - b.displayOrder).map(service => <li key={service.id} className="capability-row">
      <Icon name={(["code", "layers", "link", "shield", "database", "globe"] as const)[(service.number - 1) % 6]}/>
      <h3>{locale === "ar" ? service.titleArabic : service.title}</h3>
      <p>{locale === "ar" ? service.descriptionArabic : service.description}</p>
    </li>)}</ul>
  </section>;
}
