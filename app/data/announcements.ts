import { recurringEvents, DEFAULT_LOCATION, type RecurringEvent } from "./events";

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
            text: `No upcoming meetings scheduled at the ${DEFAULT_LOCATION}`,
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

    if (!best) {
        return {
            text: `No upcoming meetings scheduled at the ${DEFAULT_LOCATION}`,
            dateStr: "TBD",
            location: DEFAULT_LOCATION,
            eventId: "",
            link: "/events",
        };
    }

    const targetEvent = best.event;
    const meetingDayName = best.dayOffset === 0 ? `Today (${targetEvent.dayOfWeek})` : targetEvent.dayOfWeek;
    const meetingTime = targetEvent.time.split(/\s*-\s*/)[0]?.trim() || targetEvent.time;
    const location = targetEvent.location || DEFAULT_LOCATION;
    const text = `Next Meeting: ${meetingDayName} at ${meetingTime} (${targetEvent.title}) at the ${location}`;
    const link = `/events#select#${targetEvent.id}`;

    return {
        text,
        dateStr: `${meetingDayName} @ ${meetingTime}`,
        location,
        eventId: targetEvent.id,
        link,
    };
}

export const meetingAnnouncement: Announcement = {
    show: true,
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
