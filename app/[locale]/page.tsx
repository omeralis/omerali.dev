
import { notFound } from "next/navigation";
import { Hero } from "@/components/hero";
import { About } from "@/components/about";
import { Services } from "@/components/services";
import { Architecture } from "@/components/architecture";
import { CareerLog } from "@/components/career-log";
import { FeaturedProjects } from "@/components/project-showcase";
import { getGlobal, getAbout, getServices, getExperiences } from "@/lib/cms/portfolio";
import { isLocale } from "@/lib/i18n";
import { Contact } from "@/components/contact";

export const revalidate = 300;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [profile, about, services, experience] = await Promise.all([getGlobal(locale), getAbout(locale), getServices(locale), getExperiences(locale)]);
  const unavailable = locale === "ar" ? "المحتوى غير متاح حاليًا. يرجى المحاولة لاحقًا." : "Content is currently unavailable. Please try again later.";
  const empty = locale === "ar" ? "لا يوجد محتوى منشور حاليًا." : "No content is currently published.";
  const state = (id: string, message = unavailable) => <section id={id} className="section"><p className="project-state" role="status">{message}</p></section>;

  return <main id="main">
    {profile.ok ? <Hero content={profile.value.hero} careerStart={profile.value.careerStart} name={profile.value.name} role={profile.value.title.split("|")[0].trim()} stack={about.ok ? about.value.stack.flatMap(group => group.primary) : []} locale={locale}/> : state("home")}
    <FeaturedProjects locale={locale}/>
    {services.ok ? services.value.services.length ? <Services content={{ ...services.value, introduction: profile.ok ? profile.value.servicesIntroduction || "" : "" }} locale={locale}/> : state("services", empty) : state("services")}
    {profile.ok && <Architecture content={profile.value.hero.architecture}/>}
    {experience.ok ? experience.value.entries.length ? <CareerLog content={{ ...experience.value, introduction: profile.ok ? profile.value.experienceIntroduction || "" : "" }} locale={locale}/> : state("experience", empty) : state("experience")}
    {about.ok ? <About content={about.value}/> : state("about")}
    {profile.ok ? <Contact locale={locale} content={profile.value}/> : state("contact")}
  </main>;
}
