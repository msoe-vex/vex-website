import type { Metadata } from "next";
import {
    recurringEvents,
    customEvents,
    DEFAULT_LOCATION,
    type RecurringEvent,
    type CustomEvent,
} from "./events";
import locales from "./locales";
import { format24HourTime } from "@/app/util/time";

const BASE_URL = "https://msoevex.com";

const STEM_CENTER_ADDRESS = {
    "@type": "PostalAddress",
    streetAddress: "1440 N Market St",
    addressLocality: "Milwaukee",
    addressRegion: "WI",
    postalCode: "53202",
    addressCountry: "US",
} as const;

export const siteConfig = {
    name: "Raider Robotics",
    shortName: "Raider Robotics VEX U",
    description:
        "Milwaukee School of Engineering's Collegiate VEX U Robotics Team. Designing, building, and programming autonomous and driver-controlled robots for the global stage.",
    url: BASE_URL,
    ogImage: "/branding/og-image.png",
    keywords: [
        "Raider Robotics",
        "MSOE Robotics",
        "MSOE VEX U",
        "Milwaukee School of Engineering",
        "VEX U",
        "VEX Robotics",
        "STEM Center MSOE",
        "Collegiate Robotics",
        "Engineering Team",
        "Autonomous Robotics",
    ],
    creator: "Raider Robotics",
    institution: {
        name: "Milwaukee School of Engineering",
        url: "https://www.msoe.edu",
        address: {
            streetAddress: "1025 N Broadway",
            addressLocality: "Milwaukee",
            addressRegion: "WI",
            postalCode: "53202",
            addressCountry: "US",
        },
    },
    sections: [
        {
            name: "Projects & Robot Builds",
            description: locales.projects.pageDescription,
            url: `${BASE_URL}/projects`,
        },
        {
            name: "Events & Calendar",
            description:
                "Weekly recurring team meetings, build sessions, and upcoming collegiate VEX U tournament milestones.",
            url: `${BASE_URL}/events`,
        },
        {
            name: "Team Roster & Members",
            description: locales.members.pageDescription,
            url: `${BASE_URL}/members`,
        },
    ],
};

export function buildPageMetadata({
    title,
    description,
    path,
    noIndex = false,
}: {
    title?: string;
    description: string;
    path: string;
    noIndex?: boolean;
}): Metadata {
    const fullTitle = title ? `${title} | ${siteConfig.name}` : `${siteConfig.name} | MSOE VEX U`;
    return {
        ...(title ? { title } : {}),
        description,
        alternates: { canonical: path },
        openGraph: {
            title: fullTitle,
            description,
            url: path,
            images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: fullTitle }],
        },
        twitter: {
            card: "summary_large_image",
            title: fullTitle,
            description,
            images: [siteConfig.ogImage],
        },
        ...(noIndex ? { robots: { index: false, follow: false } } : {}),
    };
}

export function getOrganizationSchema() {
    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "@id": `${siteConfig.url}/#website`,
                url: siteConfig.url,
                name: siteConfig.name,
                alternateName: [siteConfig.shortName, "MSOE VEX U Robotics"],
                description: siteConfig.description,
                publisher: { "@id": `${siteConfig.url}/#organization` },
                inLanguage: "en-US",
                hasPart: siteConfig.sections.map((section) => ({
                    "@type": "WebPage",
                    name: section.name,
                    description: section.description,
                    url: section.url,
                })),
            },
            {
                "@type": "EducationalOrganization",
                "@id": `${siteConfig.url}/#organization`,
                name: siteConfig.name,
                alternateName: siteConfig.shortName,
                url: siteConfig.url,
                logo: {
                    "@type": "ImageObject",
                    url: `${siteConfig.url}${siteConfig.ogImage}`,
                    caption: `${siteConfig.name} - MSOE VEX U`,
                },
                image: `${siteConfig.url}${siteConfig.ogImage}`,
                description: siteConfig.description,
                sameAs: [locales.contact.githubUrl, locales.contact.discordUrl],
                parentOrganization: {
                    "@type": "CollegeOrUniversity",
                    name: siteConfig.institution.name,
                    url: siteConfig.institution.url,
                    address: {
                        "@type": "PostalAddress",
                        ...siteConfig.institution.address,
                    },
                },
            },
            {
                "@type": "ItemList",
                "@id": `${siteConfig.url}/#sitelinks`,
                name: "Raider Robotics Primary Sections",
                description: "Main site sections for Raider Robotics at Milwaukee School of Engineering",
                numberOfItems: siteConfig.sections.length,
                itemListElement: siteConfig.sections.map((section, idx) => ({
                    "@type": "SiteNavigationElement",
                    position: idx + 1,
                    name: section.name,
                    description: section.description,
                    url: section.url,
                })),
            },
        ],
    };
}

function buildPlace(location?: string) {
    const name = location || DEFAULT_LOCATION;
    return name === DEFAULT_LOCATION
        ? { "@type": "Place", name, address: STEM_CENTER_ADDRESS }
        : { "@type": "Place", name };
}

export function getEventsSchema(
    events: RecurringEvent[] = recurringEvents,
    custom: CustomEvent[] = events === recurringEvents ? customEvents : []
) {
    const recurringNodes = events.map((event) => {
        const [startRaw = "", endRaw = ""] = event.time.split(/\s*-\s*/);
        const startTime = format24HourTime(startRaw) ?? "18:00";
        const endTime = format24HourTime(endRaw) ?? startTime;

        return {
            "@type": "EventSeries",
            name: event.title,
            description: event.description,
            eventSchedule: {
                "@type": "Schedule",
                repeatFrequency: "P1W",
                byDay: `https://schema.org/${event.dayOfWeek}`,
                startTime,
                endTime,
                scheduleTimezone: "America/Chicago",
            },
            location: buildPlace(event.location),
        };
    });

    const customNodes = custom.flatMap((event) => {
        const parsedMs = Date.parse(event.date);
        if (!Number.isFinite(parsedMs)) return [];
        const local = new Date(parsedMs);
        const dateIso = [
            local.getFullYear(),
            String(local.getMonth() + 1).padStart(2, "0"),
            String(local.getDate()).padStart(2, "0"),
        ].join("-");
        const [startRaw = "", endRaw = ""] = event.time.split(/\s*-\s*/);
        const startTime = format24HourTime(startRaw);
        const endTime = format24HourTime(endRaw) ?? startTime;

        return [
            {
                "@type": "Event",
                name: event.title,
                description: event.description,
                startDate: startTime ? `${dateIso}T${startTime}:00` : dateIso,
                ...(endTime ? { endDate: `${dateIso}T${endTime}:00` } : {}),
                location: buildPlace(event.location),
            },
        ];
    });

    return {
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: [...recurringNodes, ...customNodes],
    };
}

export default siteConfig;
