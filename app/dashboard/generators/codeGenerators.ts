import type { Member } from "@/app/data/members";
import type { Project } from "@/app/data/projects";
import type { RecurringEvent, CustomEvent } from "@/app/data/events";
import type { Donor } from "@/app/data/donors";
import { locales } from "@/app/data/locales";

function formatJsObject(obj: unknown, indent = 4): string {
    const pad = " ".repeat(indent);
    const innerPad = " ".repeat(indent + 4);

    if (obj === null || obj === undefined) {
        return "undefined";
    }

    if (typeof obj === "string") {
        return JSON.stringify(obj);
    }

    if (typeof obj === "number" || typeof obj === "boolean") {
        return String(obj);
    }

    if (Array.isArray(obj)) {
        if (obj.length === 0) return "[]";
        // If array of primitives and short, inline them
        if (obj.every((x) => typeof x === "string" || typeof x === "number")) {
            const inlined = `[${obj.map((x) => JSON.stringify(x)).join(", ")}]`;
            if (inlined.length < 70) {
                return inlined;
            }
        }
        const items = obj.map((item) => `${innerPad}${formatJsObject(item, indent + 4)}`).join(",\n");
        return `[\n${items}\n${pad}]`;
    }

    if (typeof obj === "object") {
        const entries = Object.entries(obj).filter(([, v]) => v !== undefined);
        if (entries.length === 0) return "{}";
        const lines = entries.map(([key, val]) => {
            const formattedKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
            return `${innerPad}${formattedKey}: ${formatJsObject(val, indent + 4)}`;
        });
        return `{\n${lines.join(",\n")}\n${pad}}`;
    }

    return String(obj);
}

export function generateMembersTs(members: Member[]): string {
    const membersContent = members
        .map((m) => {
            const filtered: Record<string, unknown> = {
                id: m.id,
                name: m.name,
                role: m.role,
                subsystems: m.subsystems,
                status: m.status,
            };
            if (m.gradYear !== undefined && !Number.isNaN(m.gradYear)) filtered.gradYear = m.gradYear;
            if (m.major) filtered.major = m.major;
            if (m.image) filtered.image = m.image;
            if (m.github) filtered.github = m.github;
            if (m.linkedin) filtered.linkedin = m.linkedin;
            if (m.contributions) filtered.contributions = m.contributions;
            return "    " + formatJsObject(filtered, 4);
        })
        .join(",\n");

    return `export type SubsystemRole = "Controls" | "Design" | "Eboard";
export type MemberStatus = "active" | "alumni";

export const SUBSYSTEM_ROLES: (SubsystemRole | "All")[] = ["All", "Controls", "Design", "Eboard"];

export interface Member {
    id: string;
    name: string;
    role: string;
    subsystems: SubsystemRole[];
    subsystem?: SubsystemRole;
    status: MemberStatus;
    gradYear?: number;
    major?: string;
    image?: string;
    github?: string;
    linkedin?: string;
    contributions?: string;
}

export const members: Member[] = [
${membersContent}
];

export default members;
`;
}

export function generateProjectsTs(projects: Project[]): string {
    const projectsContent = projects
        .map((p) => {
            const filtered: Record<string, unknown> = {
                id: p.id,
                title: p.title,
                season: p.season,
                orderIndex: p.orderIndex,
                description: p.description,
            };
            if (p.image) filtered.image = p.image;
            if (p.githubUrl) filtered.githubUrl = p.githubUrl;
            if (p.awards && p.awards.length > 0) filtered.awards = p.awards;
            if (p.highlights && p.highlights.length > 0) filtered.highlights = p.highlights;
            return "    " + formatJsObject(filtered, 4);
        })
        .join(",\n");

    return `export interface Project {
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

export const projects: Project[] = [
${projectsContent}
];

/**
 * Comparator sorting primarily by season descending and secondarily by orderIndex descending.
 */
export function compareProjects(a: Project, b: Project): number {
    if (a.season !== b.season) {
        return b.season.localeCompare(a.season);
    }
    return b.orderIndex - a.orderIndex;
}

/**
 * Returns a sorted clone of the projects list.
 */
export function getSortedProjects(list: Project[] = projects): Project[] {
    return [...list].sort(compareProjects);
}

/**
 * Dynamically derives unique sorted seasons from the projects archive with "All" prepended.
 */
export function getAvailableSeasons(list: Project[] = projects): string[] {
    const seasonSet = new Set(list.map((p) => p.season));
    const sorted = Array.from(seasonSet).sort().reverse();
    return ["All", ...sorted];
}

export default projects;
`;
}

export function generateEventsTs(
    recurring: RecurringEvent[],
    custom: CustomEvent[]
): string {
    const recurringContent = recurring.map((e) => "    " + formatJsObject(e, 4)).join(",\n");
    const customContent = custom.map((e) => "    " + formatJsObject(e, 4)).join(",\n");

    return `export interface BaseEvent {
    id: string;
    title: string;
    description?: string;
    time: string; // e.g. "6:00 PM - 8:00 PM"
    location: string;
    locationUrl?: string;
}

export interface RecurringEvent extends BaseEvent {
    dayOfWeek: "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";
    frequency?: string; // e.g. "Weekly"
}

export interface CustomEvent extends BaseEvent {
    date: string; // Month Day, Year e.g. "November 14, 2026"
    category: "Competition" | "Outreach" | "Workshop" | "Social";
}

export const STEM_CENTER_URL = "https://www.msoe.edu/about-msoe/k-12-stem-at-msoe/we-energies-stem-center/";
export const DEFAULT_LOCATION = "We Energies STEM Center at MSOE";

export const recurringEvents: RecurringEvent[] = [
${recurringContent}
];

export const customEvents: CustomEvent[] = [
${customContent}
];

const DAY_ORDER: Record<RecurringEvent["dayOfWeek"], number> = {
    Monday: 0,
    Tuesday: 1,
    Wednesday: 2,
    Thursday: 3,
    Friday: 4,
    Saturday: 5,
    Sunday: 6,
};

/**
 * Returns a clone of custom events sorted chronologically ascending (invalid dates last).
 */
export function getSortedCustomEvents(list: CustomEvent[] = customEvents): CustomEvent[] {
    return [...list].sort((a, b) => {
        const timeA = Date.parse(a.date);
        const timeB = Date.parse(b.date);
        const validA = Number.isFinite(timeA);
        const validB = Number.isFinite(timeB);
        if (!validA && !validB) return 0;
        if (!validA) return 1;
        if (!validB) return -1;
        return timeA - timeB;
    });
}

/**
 * Returns a clone of recurring events sorted Monday through Sunday.
 */
export function getSortedRecurringEvents(list: RecurringEvent[] = recurringEvents): RecurringEvent[] {
    return [...list].sort(
        (a, b) => (DAY_ORDER[a.dayOfWeek] ?? 7) - (DAY_ORDER[b.dayOfWeek] ?? 7)
    );
}

const eventsData = {
    recurringEvents,
    customEvents
};

export default eventsData;
`;
}

export function generateDonorsTs(donors: Donor[]): string {
    const donorsContent = donors.map((d) => "    " + formatJsObject(d, 4)).join(",\n");

    return `export interface Donor {
    alt: string;
    img: string;
    link: string;
}

export const donors: Donor[] = [
${donorsContent}
];

export default donors;
`;
}

export function generateAnnouncementsTs(showBanner: boolean): string {
    return `import { recurringEvents, DEFAULT_LOCATION, type RecurringEvent } from "./events";

export interface Announcement {
    show: boolean;
    text: string;
    date?: string;
    location?: string;
    link?: string;
    eventId?: string;
}

const WEEKDAYS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
] as const;

const MILWAUKEE_FORMATTER = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "long",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
});

function parseTimeToMinutes(raw: string): number | null {
    const match = raw.trim().match(/^(\\d{1,2}):(\\d{2})\\s*(AM|PM)?$/i);
    if (!match) return null;
    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const meridiem = match[3]?.toUpperCase();
    if (minutes < 0 || minutes > 59) return null;
    if (meridiem) {
        if (hours < 1 || hours > 12) return null;
        if (meridiem === "AM") {
            hours = hours === 12 ? 0 : hours;
        } else {
            hours = hours === 12 ? 12 : hours + 12;
        }
    } else if (hours < 0 || hours > 23) {
        return null;
    }
    return hours * 60 + minutes;
}

/**
 * Computes the next upcoming recurring meeting in Milwaukee (America/Chicago) time.
 * Advances past today's meeting once its parsed end time has passed.
 */
export function getNextMeetingDetails(
    now: Date = new Date(),
    events: RecurringEvent[] = recurringEvents
): {
    text: string;
    dateStr: string;
    location: string;
    eventId: string;
    link: string;
} {
    if (events.length === 0) {
        return {
            text: \`No upcoming meetings scheduled at the \${DEFAULT_LOCATION}\`,
            dateStr: "TBD",
            location: DEFAULT_LOCATION,
            eventId: "",
            link: "/events",
        };
    }

    const safeNow = Number.isNaN(now.getTime()) ? new Date() : now;
    const parts = MILWAUKEE_FORMATTER.formatToParts(safeNow);
    const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Monday";
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
    const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    const nowMinutes = hour * 60 + minute;
    const todayIndex = WEEKDAYS.indexOf(weekday as (typeof WEEKDAYS)[number]);
    const resolvedTodayIndex = todayIndex === -1 ? 1 : todayIndex;

    let best: { event: RecurringEvent; dayOffset: number; score: number } | null = null;

    for (const event of events) {
        const eventDayIndex = WEEKDAYS.indexOf(event.dayOfWeek);
        if (eventDayIndex === -1) continue;

        const [startRaw = "", endRaw = ""] = event.time.split(/\\s*-\\s*/);
        const startMinutes = parseTimeToMinutes(startRaw) ?? 0;
        const endMinutes = parseTimeToMinutes(endRaw) ?? parseTimeToMinutes(startRaw);

        let dayOffset = (eventDayIndex - resolvedTodayIndex + 7) % 7;
        if (dayOffset === 0 && endMinutes !== null && nowMinutes >= endMinutes) {
            dayOffset = 7;
        }

        const score = dayOffset * 1440 + startMinutes;
        if (!best || score < best.score) {
            best = { event, dayOffset, score };
        }
    }

    if (!best) {
        return {
            text: \`No upcoming meetings scheduled at the \${DEFAULT_LOCATION}\`,
            dateStr: "TBD",
            location: DEFAULT_LOCATION,
            eventId: "",
            link: "/events",
        };
    }

    const targetEvent = best.event;
    const meetingDayName = best.dayOffset === 0 ? \`Today (\${targetEvent.dayOfWeek})\` : targetEvent.dayOfWeek;
    const meetingTime = targetEvent.time.split(/\\s*-\\s*/)[0]?.trim() || targetEvent.time;
    const location = targetEvent.location || DEFAULT_LOCATION;
    const text = \`Next Meeting: \${meetingDayName} at \${meetingTime} (\${targetEvent.title}) at the \${location}\`;
    const link = \`/events#select#\${targetEvent.id}\`;

    return {
        text,
        dateStr: \`\${meetingDayName} @ \${meetingTime}\`,
        location,
        eventId: targetEvent.id,
        link,
    };
}

export const meetingAnnouncement: Announcement = {
    show: ${showBanner ? "true" : "false"},
    ...(() => {
        const details = getNextMeetingDetails();
        return {
            text: details.text,
            date: details.dateStr,
            location: details.location,
            eventId: details.eventId,
            link: details.link
        };
    })()
};

export default meetingAnnouncement;
`;
}

export function generateLocalesTs(localesData: typeof locales): string {
    const formatted = formatJsObject(localesData, 0);
    return `/**
 * Static UI text and copy for all pages across the Raider Robotics website.
 * Centralized here for easy updating without modifying UI components.
 */
export const locales = ${formatted};

export default locales;
`;
}

export function generateFeaturesTs(featuresList: string[]): string {
    const sorted = [...featuresList].sort();
    return `const features: string[] = ${JSON.stringify(sorted)};

export default features;
`;
}

