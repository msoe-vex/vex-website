"use client";

import { useState, useCallback, useMemo } from "react";
import projects, { getAvailableSeasons, getSortedProjects } from "@/app/data/projects";
import locales from "@/app/data/locales";
import { useHashSelection } from "@/app/util/useHashSelection";
import { ProjectCard } from "@/app/components/cards";

const seasons = getAvailableSeasons();

export default function ProjectsGrid() {
    const [selectedSeason, setSelectedSeason] = useState<string>("All");

    const onHashSelect = useCallback((targetId: string) => {
        if (projects.some((p) => p.id === targetId)) setSelectedSeason("All");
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
        <>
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
        </>
    );
}
