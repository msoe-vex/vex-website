import { recurringEvents, DEFAULT_LOCATION, type RecurringEvent } from "./events";
import { computeNextMeetingDetails } from "@/app/util/dataHelpers";
import announcementData from "./announcements.json";

export interface Announcement {
    show: boolean;
}

export function getNextMeetingDetails(
    now: Date = new Date(),
    events: RecurringEvent[] = recurringEvents
) {
    return computeNextMeetingDetails(events, DEFAULT_LOCATION, now);
}

export const meetingAnnouncement: Announcement = announcementData;

export default meetingAnnouncement;
