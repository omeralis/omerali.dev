import Image from "next/image";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { CaseStudy, ProjectMedia } from "@/lib/cms/project-types";
import { getProjectMessages } from "@/lib/content/projects";
import { getFeaturedProjects } from "@/lib/cms/projects";
import { Icon } from "./icon";

const typeIcons = { Enterprise: "shield", Government: "globe", Business: "briefcase", Personal: "code", Other: "layers" } as const;

export function ProjectImage({ image, title, priority = false, sizes = "(max-width: 1300px) 90vw, 1100px" }: { image: ProjectMedia; title: string; priority?: boolean; sizes?: string }) {
  // Repository images are root-relative; CMS media is always absolute.
  const { hostname, pathname } = new URL(image.url, "https://omerali.dev");
  const localMedia = ["localhost", "127.0.0.1"].includes(hostname);
  return <Image src={image.url} alt={image.alternativeText || title} width={image.width} height={image.height} sizes={sizes} priority={priority} unoptimized={localMedia || pathname.endsWith(".svg")} className="project-image"/>;
}
export function TechnologyLabels({ project }: { project: CaseStudy }) {
  return project.technologies.length ? <ul className="project-technologies">{project.technologies.map(technology => <li key={technology.documentId}><bdi dir="ltr">{technology.name}</bdi></li>)}</ul> : null;
}
export function ProjectShowcase({ projects, locale }: { projects: CaseStudy[]; locale: Locale }) {
  const t = getProjectMessages(locale);
  return <div className="project-showcase">{projects.map(project => { const href = `/${locale}/projects/${project.slug}`; return <article className="project-preview" key={project.documentId}>
    <Link href={href} className={project.coverImage ? "project-art" : "project-art is-icon"} tabIndex={-1} aria-hidden="true">{project.coverImage ? <ProjectImage image={project.coverImage} title={project.title} sizes="(max-width: 680px) 90vw, 400px"/> : <Icon name={typeIcons[project.projectType]}/>}</Link>
    <div className="project-summary">
      <p className="project-kind">{t.types[project.projectType]}</p>
      <h3><Link href={href}>{project.title}</Link></h3>
      {project.shortDescription && <p>{project.shortDescription}</p>}
      <TechnologyLabels project={project}/>
      <div className="project-links"><Link className="text-link" href={href} aria-label={`${t.caseStudy}: ${project.title}`}>{t.caseStudy}</Link>{project.demoUrl && <a className="text-link" href={project.demoUrl} target="_blank" rel="noopener noreferrer">{t.demo}</a>}</div>
    </div>
  </article>; })}</div>;
}
export async function FeaturedProjects({ locale }: { locale: Locale }) {
  const t = getProjectMessages(locale), result = await getFeaturedProjects(locale);
  return <section id="projects" className="section projects-section" aria-labelledby="projects-heading">
    <div className="section-heading"><h2 id="projects-heading">{t.selected}</h2><p className="section-introduction">{t.introduction}</p></div>
    {result.ok && result.value.projects.length ? <ProjectShowcase projects={result.value.projects} locale={locale}/> : <p className="project-state" role="status">{result.ok ? t.empty : t.unavailable}</p>}
    <Link className="button secondary" href={`/${locale}/projects`}>{t.all}</Link>
  </section>;
}
