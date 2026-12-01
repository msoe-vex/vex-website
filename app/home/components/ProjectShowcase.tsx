import { getSortedProjects } from "@/app/data/projects";
import locales from "@/app/data/locales";
import Link from "next/link";
import { ProjectCard } from "@/app/components/cards";

export default function ProjectShowcase() {
    const recentProjects = getSortedProjects().slice(0, 3);

    return (
        <section id="projects" className="py-8 px-4 bg-[#111111] text-white">
            <div className="section-container">
                <div className="section-header-row">
                    <div>
                        <div className="section-eyebrow-row">
                            <span className="section-diamond" />
                            <span className="section-eyebrow">{locales.projects.sectionSubtitle}</span>
                        </div>
                        <h2 className="section-title">{locales.projects.recentTitle}</h2>
                    </div>
                    <Link href="/projects" className="section-link">
                        {locales.projects.recentCta}
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {recentProjects.map((project) => (
                        <ProjectCard
                            key={project.id}
                            project={project}
                            href={`/projects#select#${project.id}`}
                            ctaText={locales.projects.cardCta}
                            maxHighlights={2}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}
