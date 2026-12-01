import projectsData from "./projects.json";

export interface Project {
    id: string;
    title: string;
    season: string;
    orderIndex: number; // Higher numbers represent later in the season (displayed first)
    description: string;
    image?: string;
    githubUrl?: string;
    awards?: string[];
    highlights?: string[];
}

export const projects: Project[] = projectsData as Project[];

export function compareProjects(a: Project, b: Project): number {
    if (a.season !== b.season) {
        return b.season.localeCompare(a.season);
    }
    return b.orderIndex - a.orderIndex;
}

export function getSortedProjects(list: Project[] = projects): Project[] {
    return [...list].sort(compareProjects);
}

export function getAvailableSeasons(list: Project[] = projects): string[] {
    const sorted = Array.from(new Set(list.map((p) => p.season))).sort().reverse();
    return ["All", ...sorted];
}

export default projects;
