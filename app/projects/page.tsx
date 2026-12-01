"use client";

import { useState, useCallback, useMemo } from "react";
import projects, { getAvailableSeasons, getSortedProjects } from "@/app/data/projects";
import locales from "@/app/data/locales";
import { useHashSelection } from "@/app/util/useHashSelection";
import { ProjectCard } from "@/app/components/cards";

const seasons = getAvailableSeasons();

export default function ProjectsPage() {
    const [selectedSeason, setSelectedSeason] = useState<string>("All");

    const onHashSelect = useCallback((targetId: string) => {
        if (projects.some((p) => p.id === targetId)) {
            setSelectedSeason("All");
        }
    }, []);

    const highlightedId = useHashSelection(onHashSelect);

    const filteredProjects = useMemo(
        () =>
            getSortedProjects(
                selectedSeason === "All" ? projects : projects.filter((p) => p.season === selectedSeason)
            ),
        [selectedSeason]
    );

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

                <div className="flex flex-wrap items-center gap-2 bg-[#141416] p-3 border border-[#26262b]">
                    <span className="pub-filter-label">{locales.projects.filterLabel}</span>
                    {seasons.map((season) => (
                        <button
                            key={season}
                            onClick={() => setSelectedSeason(season)}
                            className={`px-3 py-1 text-xs font-bold uppercase tracking-wider transition-all clip-chamfer-btn ${
                                selectedSeason === season
                                    ? "bg-[#c5050c] text-white shadow-md"
                                    : "bg-[#222222] text-gray-400 hover:text-white hover:bg-[#2c2c32]"
                            }`}
                        >
                            {season}
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredProjects.map((project, index) => (
                        <ProjectCard
                            key={project.id}
                            project={project}
                            isSelected={highlightedId === project.id}
                            showSourceLink
                            eagerImage={index < 3}
                        />
                    ))}
                </div>
            </div>
        </main>
    );
}
