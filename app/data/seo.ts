import { recurringEvents, DEFAULT_LOCATION } from "./events";
import locales from "./locales";

/**
 * Centralized SEO configurations, structured JSON-LD schemas, and crawl metadata.
 */
export const siteConfig = {
    name: "Raider Robotics",
    shortName: "Raider Robotics VEX U",
    description: "Milwaukee School of Engineering's Collegiate VEX U Robotics Team. Designing, building, and programming autonomous and driver-controlled robots for the global stage.",
    url: "https://www.msoevex.com", // Official team domain
    ogImage: "/branding/RR_Logo.png",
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
        "Autonomous Robotics"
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
            addressCountry: "US"
        }
    },
    sections: [
        {
            name: "Projects & Robot Builds",
            description: locales.projects.pageDescription,
            url: "https://www.msoevex.com/projects"
        },
        {
            name: "Events & Calendar",
            description: "Weekly recurring team meetings, build sessions, and upcoming collegiate VEX U tournament milestones.",
            url: "https://www.msoevex.com/events"
        },
        {
            name: "Team Roster & Members",
            description: locales.members.pageDescription,
            url: "https://www.msoevex.com/members"
        }
    ]
};

/**
 * Generates JSON-LD schema combining WebSite, Organization, and SiteNavigationElement
 * for Google Search SERP sitelinks (Title -> Description -> Projects, Events, Members).
 */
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
                publisher: {
                    "@id": `${siteConfig.url}/#organization`
                },
                inLanguage: "en-US",
                hasPart: siteConfig.sections.map((section) => ({
                    "@type": "WebPage",
                    name: section.name,
                    description: section.description,
                    url: section.url
                }))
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
                    caption: `${siteConfig.name} - MSOE VEX U`
                },
                image: `${siteConfig.url}${siteConfig.ogImage}`,
                description: siteConfig.description,
                sameAs: [
                    locales.contact.githubUrl,
                    locales.contact.discordUrl
                ],
                parentOrganization: {
                    "@type": "CollegeOrUniversity",
                    name: siteConfig.institution.name,
                    url: siteConfig.institution.url,
                    address: {
                        "@type": "PostalAddress",
                        ...siteConfig.institution.address
                    }
                }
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
                    url: section.url
                }))
            }
        ]
    };
}

function to24HourTime(raw: string): string | null {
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
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Generates JSON-LD schema for weekly recurring team meetings and events
 */
export function getEventsSchema(events = recurringEvents) {
    return {
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: events.map((event, index) => {
            const [startRaw = "", endRaw = ""] = event.time.split(/\s*-\s*/);
            const startTime = to24HourTime(startRaw) ?? "18:00";
            const endTime = to24HourTime(endRaw) ?? startTime;

            return {
                "@type": "Event",
                position: index + 1,
                name: event.title,
                description: event.description,
                eventSchedule: {
                    "@type": "Schedule",
                    repeatFrequency: "P1W",
                    byDay: `https://schema.org/${event.dayOfWeek}`,
                    startTime,
                    endTime
                },
                location: {
                    "@type": "Place",
                    name: event.location || DEFAULT_LOCATION,
                    address: {
                        "@type": "PostalAddress",
                        streetAddress: "1440 N Market St",
                        addressLocality: "Milwaukee",
                        addressRegion: "WI",
                        postalCode: "53202",
                        addressCountry: "US"
                    }
                }
            };
        })
    };
}

export default siteConfig;

