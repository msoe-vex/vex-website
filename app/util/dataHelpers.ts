import type { CustomEvent, RecurringEvent } from "@/app/data/events";
import type { Project } from "@/app/data/projects";

const WEEKDAYS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
] as const;

const DAY_ORDER: Record<RecurringEvent["dayOfWeek"], number> = {
    Monday: 0,
    Tuesday: 1,
    Wednesday: 2,
    Thursday: 3,
    Friday: 4,
    Saturday: 5,
    Sunday: 6,
};

const MILWAUKEE_FORMATTER = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "long",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
});

/**
 * Parses a 12-hour ("6:00 PM") or 24-hour ("18:00") clock string into minutes since midnight.
 */
export function parseTimeToMinutes(raw: string): number | null {
    const match = raw.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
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
 * Formats a 12-hour or 24-hour clock string as zero-padded 24-hour "HH:MM".
 */
export function format24HourTime(raw: string): string | null {
    const totalMinutes = parseTimeToMinutes(raw);
    if (totalMinutes === null) return null;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Computes the next upcoming recurring meeting in Milwaukee (America/Chicago) time.
 * Advances past today's meeting once its parsed end time has passed.
 */
export function computeNextMeetingDetails(
    events: RecurringEvent[],
    defaultLocation: string,
    now: Date = new Date()
): {
    text: string;
    dateStr: string;
    location: string;
    eventId: string;
    link: string;
} {
    const empty = {
        text: `No upcoming meetings scheduled at the ${defaultLocation}`,
        dateStr: "TBD",
        location: defaultLocation,
        eventId: "",
        link: "/events",
    };
    if (events.length === 0) return empty;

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

        const [startRaw = "", endRaw = ""] = event.time.split(/\s*-\s*/);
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

    if (!best) return empty;

    const targetEvent = best.event;
    const meetingDayName = best.dayOffset === 0 ? `Today (${targetEvent.dayOfWeek})` : targetEvent.dayOfWeek;
    const meetingTime = targetEvent.time.split(/\s*-\s*/)[0]?.trim() || targetEvent.time;
    const location = targetEvent.location || defaultLocation;

    return {
        text: `Next Meeting: ${meetingDayName} at ${meetingTime} (${targetEvent.title}) at the ${location}`,
        dateStr: `${meetingDayName} @ ${meetingTime}`,
        location,
        eventId: targetEvent.id,
        link: `/events#select#${targetEvent.id}`,
    };
}

/**
 * Returns a clone of custom events sorted chronologically ascending (invalid dates last).
 */
export function sortCustomEvents(list: CustomEvent[]): CustomEvent[] {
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
export function sortRecurringEvents(list: RecurringEvent[]): RecurringEvent[] {
    return [...list].sort(
        (a, b) => (DAY_ORDER[a.dayOfWeek] ?? 7) - (DAY_ORDER[b.dayOfWeek] ?? 7)
    );
}

/**
 * Comparator sorting primarily by season descending and secondarily by orderIndex descending.
 */
export function compareProjects(a: Project, b: Project): number {
    if (a.season !== b.season) {
        return b.season.localeCompare(a.season);
    }
    return b.orderIndex - a.orderIndex;
}

export function sortProjects(list: Project[]): Project[] {
    return [...list].sort(compareProjects);
}

export function getUniqueSeasons(list: Project[]): string[] {
    const sorted = Array.from(new Set(list.map((p) => p.season))).sort().reverse();
    return ["All", ...sorted];
}
