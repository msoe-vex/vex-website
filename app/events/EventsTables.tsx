"use client";

import {
    recurringEvents,
    getSortedCustomEvents,
    type BaseEvent,
    type CustomEvent,
} from "@/app/data/events";
import locales from "@/app/data/locales";
import { useHashSelection } from "@/app/util/useHashSelection";
import { safeHref } from "@/app/components/cards";

const sortedCustomEvents = getSortedCustomEvents();

const CATEGORY_STYLES: Record<CustomEvent["category"], string> = {
    Competition: "bg-red-950 text-red-300 border border-red-800",
    Workshop: "bg-blue-950 text-blue-300 border border-blue-800",
    Outreach: "bg-emerald-950 text-emerald-300 border border-emerald-800",
    Social: "bg-emerald-950 text-emerald-300 border border-emerald-800",
};

function LocationCell({ event }: { event: BaseEvent }) {
    const locationHref = safeHref(event.locationUrl);
    return (
        <td className="py-3.5 px-4 text-gray-300">
            {locationHref ? (
                <a
                    href={locationHref}
                    target="_blank"
                    rel="noreferrer"
                    className="text-gray-300 hover:text-white underline"
                >
                    {event.location}
                </a>
            ) : (
                event.location
            )}
        </td>
    );
}

function EventTableSection({
    title,
    headers,
    children,
}: {
    title: string;
    headers: string[];
    children: React.ReactNode;
}) {
    return (
        <section className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
                <span className="section-diamond" />
                <h2 className="text-xl md:text-2xl font-bold uppercase tracking-wider">{title}</h2>
            </div>

            <div className="overflow-x-auto bg-[#141416] border border-[#26262b] shadow-xl clip-chamfer-btn">
                <table className="w-full text-left text-xs md:text-sm">
                    <thead className="bg-[#1c1c20] text-gray-300 uppercase tracking-wider text-[11px] border-b border-[#2b2b2b]">
                        <tr>
                            {headers.map((h) => (
                                <th key={h} className="py-3 px-4">
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#222228]">{children}</tbody>
                </table>
            </div>
        </section>
    );
}

function rowClass(isSelected: boolean): string {
    return `transition-all duration-300 ${
        isSelected
            ? "bg-[#2a1114] border-l-4 border-l-[#c5050c] shadow-[inset_0_0_15px_rgba(197,5,12,0.35)]"
            : "hover:bg-[#1a1a1f]"
    }`;
}

export default function EventsTables() {
    const highlightedId = useHashSelection();

    return (
        <>
            <EventTableSection
                title={locales.events.recurringTitle}
                headers={["Day", "Time", "Event", "Location"]}
            >
                {recurringEvents.map((event) => {
                    const isSelected = highlightedId === event.id;
                    return (
                        <tr id={event.id} key={event.id} className={rowClass(isSelected)}>
                            <td className="py-3.5 px-4 font-bold text-white whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                    <span className="badge-season px-2 py-0.5 inline-block">
                                        {event.dayOfWeek}
                                    </span>
                                    {isSelected && <span className="badge-selected">Selected</span>}
                                </div>
                            </td>
                            <td className="py-3.5 px-4 text-gray-300 whitespace-nowrap">{event.time}</td>
                            <td className="py-3.5 px-4">
                                <div className={`font-bold transition-colors ${isSelected ? "text-[#f87171]" : "text-white"}`}>
                                    {event.title}
                                </div>
                                {event.description && (
                                    <div className="text-gray-400 text-xs mt-0.5 leading-relaxed">
                                        {event.description}
                                    </div>
                                )}
                            </td>
                            <LocationCell event={event} />
                        </tr>
                    );
                })}
            </EventTableSection>

            <EventTableSection
                title={locales.events.customTitle}
                headers={["Date", "Category", "Event", "Location"]}
            >
                {sortedCustomEvents.length === 0 ? (
                    <tr>
                        <td colSpan={4} className="py-8 px-4 text-center text-gray-400">
                            {locales.events.emptyEventsText}
                        </td>
                    </tr>
                ) : (
                    sortedCustomEvents.map((event) => {
                        const isSelected = highlightedId === event.id;
                        return (
                            <tr id={event.id} key={event.id} className={rowClass(isSelected)}>
                                <td className="py-3.5 px-4 font-bold text-white whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                        <span>{event.date}</span>
                                        {isSelected && <span className="badge-selected">Selected</span>}
                                    </div>
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                    <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${CATEGORY_STYLES[event.category]}`}>
                                        {event.category}
                                    </span>
                                </td>
                                <td className="py-3.5 px-4">
                                    <div className={`font-bold transition-colors ${isSelected ? "text-[#f87171]" : "text-white"}`}>
                                        {event.title}
                                    </div>
                                    <div className="text-gray-400 text-xs mt-0.5 leading-relaxed">
                                        {event.time}
                                        {event.description ? ` • ${event.description}` : ""}
                                    </div>
                                </td>
                                <LocationCell event={event} />
                            </tr>
                        );
                    })
                )}
            </EventTableSection>
        </>
    );
}
