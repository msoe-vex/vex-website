import { DEFAULT_LOCATION, STEM_CENTER_URL } from "@/app/data/events";
import locales from "@/app/data/locales";
import { buildPageMetadata, getEventsSchema } from "@/app/data/seo";
import EventsTables from "./EventsTables";

export const metadata = buildPageMetadata({
    title: locales.events.pageTitle,
    description: "Weekly recurring team meetings, build sessions, and upcoming collegiate VEX U tournament milestones.",
    path: "/events",
});

export default function EventsPage() {
    return (
        <main className="min-h-screen bg-[#0d0d0d] text-white py-12 px-4">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(getEventsSchema()).replace(/</g, "\\u003c") }}
            />
            <div className="max-w-6xl mx-auto flex flex-col gap-10">
                {/* Header */}
                <div className="border-b-2 border-[#2b2b2b] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="section-diamond" />
                            <span className="section-eyebrow">{locales.events.sectionSubtitle}</span>
                        </div>
                        <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight">
                            {locales.events.pageTitle}
                        </h1>
                    </div>

                    {/* Primary Location Card */}
                    <div className="bg-[#161619] border-l-4 border-[#c5050c] p-4 text-xs max-w-md shadow-lg clip-chamfer-btn">
                        <span className="pub-info-label">{locales.events.homeLabLabel}</span>
                        <p className="text-white font-semibold text-sm">{DEFAULT_LOCATION}</p>
                        <a
                            href={STEM_CENTER_URL}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block mt-2 text-[#f87171] hover:text-white underline font-bold uppercase tracking-wider transition-colors"
                        >
                            {locales.events.directionsLink}
                        </a>
                    </div>
                </div>

                <EventsTables />
            </div>
        </main>
    );
}
