import { recurringEvents, DEFAULT_LOCATION, type RecurringEvent } from "./events";
import { parseTimeToMinutes } from "@/app/util/time";
import announcementData from "./announcements.json";

export interface Announcement {
    show: boolean;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

const MILWAUKEE_FORMATTER = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "long",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
});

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
    const empty = {
        text: `No upcoming meetings scheduled at the ${DEFAULT_LOCATION}`,
        dateStr: "TBD",
        location: DEFAULT_LOCATION,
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
    const location = targetEvent.location || DEFAULT_LOCATION;

    return {
        text: `Next Meeting: ${meetingDayName} at ${meetingTime} (${targetEvent.title}) at the ${location}`,
        dateStr: `${meetingDayName} @ ${meetingTime}`,
        location,
        eventId: targetEvent.id,
        link: `/events#select#${targetEvent.id}`,
    };
}

export const meetingAnnouncement: Announcement = announcementData;

export default meetingAnnouncement;
