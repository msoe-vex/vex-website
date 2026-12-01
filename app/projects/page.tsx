import locales from "@/app/data/locales";
import { buildPageMetadata } from "@/app/data/seo";
import ProjectsGrid from "./ProjectsGrid";

export const metadata = buildPageMetadata({
    title: locales.projects.archiveTitle,
    description: locales.projects.pageDescription,
    path: "/projects",
});

export default function ProjectsPage() {
    return (
        <main className="min-h-screen bg-[#0d0d0d] text-white py-12 px-4">
            <div className="max-w-7xl mx-auto flex flex-col gap-8">
                <div className="border-b-2 border-[#2b2b2b] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <div className="section-eyebrow-container">
                            <span className="section-diamond" />
                            <span className="section-eyebrow">{locales.projects.pageSubtitle}</span>
                        </div>
                        <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight">
                            {locales.projects.archiveTitle}
                        </h1>
                    </div>
                    <p className="text-gray-400 text-xs md:text-sm max-w-md">{locales.projects.pageDescription}</p>
                </div>

                <ProjectsGrid />
            </div>
        </main>
    );
}
