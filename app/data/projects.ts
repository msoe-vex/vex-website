import { compareProjects, sortProjects, getUniqueSeasons } from "@/app/util/dataHelpers";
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

export { compareProjects };

export function getSortedProjects(list: Project[] = projects): Project[] {
    return sortProjects(list);
}

export function getAvailableSeasons(list: Project[] = projects): string[] {
    return getUniqueSeasons(list);
}

export default projects;
