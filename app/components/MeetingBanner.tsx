"use client";

import { useSyncExternalStore } from "react";
import meetingAnnouncement, { getNextMeetingDetails } from "@/app/data/announcements";
import locales from "@/app/data/locales";
import Link from "next/link";

let cachedDetails: ReturnType<typeof getNextMeetingDetails> | null = null;

function subscribe(onStoreChange: () => void) {
    if (!meetingAnnouncement.show) return () => {};
    const id = window.setInterval(onStoreChange, 60_000);
    return () => window.clearInterval(id);
}

function getClientSnapshot() {
    const next = getNextMeetingDetails();
    if (!cachedDetails || cachedDetails.text !== next.text || cachedDetails.link !== next.link) {
        cachedDetails = next;
    }
    return cachedDetails;
}

function getServerSnapshot() {
    return null;
}

/**
 * Top announcement strip highlighting the next upcoming team meeting.
 * Scrolls naturally with the page content above the navigation bar.
 */
export default function MeetingBanner() {
    const details = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

    if (!meetingAnnouncement.show) return null;

    return (
        <aside className="w-full bg-[#111113] border-b-2 border-[#c5050c] text-white text-xs sm:text-sm font-sans tracking-wide">
            <div className="max-w-7xl mx-auto px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-1 text-center sm:text-left">
                <div className="flex items-center gap-2">
                    <span className="inline-block w-2 h-2 bg-[#c5050c] rotate-45 animate-pulse" />
                    <span className="font-semibold text-gray-200">
                        {details ? details.text : "\u00A0"}
                    </span>
                </div>
                <Link
                    href={details ? details.link : "/events"}
                    className="text-[#f87171] hover:text-white underline underline-offset-2 transition-colors uppercase font-bold text-xs"
                >
                    {locales.events.bannerLink}
                </Link>
            </div>
        </aside>
    );
}
