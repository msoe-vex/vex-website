import { sortCustomEvents, sortRecurringEvents } from "@/app/util/dataHelpers";
import eventsData from "./events.json";

export interface BaseEvent {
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

export const recurringEvents: RecurringEvent[] = eventsData.recurringEvents as RecurringEvent[];
export const customEvents: CustomEvent[] = eventsData.customEvents as CustomEvent[];

export function getSortedCustomEvents(list: CustomEvent[] = customEvents): CustomEvent[] {
    return sortCustomEvents(list);
}

export function getSortedRecurringEvents(list: RecurringEvent[] = recurringEvents): RecurringEvent[] {
    return sortRecurringEvents(list);
}
