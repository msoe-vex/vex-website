import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { stripTypeScriptTypes } from "node:module";

import { getNextMeetingDetails } from "../app/data/announcements";
import {
    DEFAULT_LOCATION,
    getSortedCustomEvents,
    getSortedRecurringEvents,
    type CustomEvent,
    type RecurringEvent,
} from "../app/data/events";
import { members } from "../app/data/members";
import {
    compareProjects,
    getAvailableSeasons,
    projects,
    type Project,
} from "../app/data/projects";
import { donors } from "../app/data/donors";
import features from "../app/data/features";
import siteConfig, { getEventsSchema, getOrganizationSchema } from "../app/data/seo";
import locales from "../app/data/locales";
import { ALLOWED_RASTER_EXTENSIONS, getAssetWebPath } from "../app/util/assetPolicy";
import {
    generateAnnouncementsTs,
    generateDonorsTs,
    generateEventsTs,
    generateFeaturesTs,
    generateLocalesTs,
    generateMembersTs,
    generateProjectsTs,
} from "../app/dashboard/generators/codeGenerators";

function assertValidTypeScript(source: string, filename: string) {
    assert.doesNotThrow(
        () => stripTypeScriptTypes(source, { mode: "strip" }),
        `Expected valid TypeScript syntax for ${filename}`
    );
}

test("getNextMeetingDetails handles America/Chicago timezone, midnight, 9 PM cutoff, and weekends", () => {
    // Monday Jan 12, 2026 00:00 CST (America/Chicago midnight "24" edge case)
    const monMidnight = new Date("2026-01-12T06:00:00Z");
    assert.equal(getNextMeetingDetails(monMidnight).dateStr, "Today (Monday) @ 6:00 PM");
    assert.equal(getNextMeetingDetails(monMidnight).eventId, "rec-meeting-mon");

    // Monday Jan 12, 2026 7:30 PM CST (UTC is Tuesday 01:30Z, Chicago is still Monday during meeting)
    const monDuring = new Date("2026-01-13T01:30:00Z");
    assert.equal(getNextMeetingDetails(monDuring).dateStr, "Today (Monday) @ 6:00 PM");
    assert.equal(getNextMeetingDetails(monDuring).eventId, "rec-meeting-mon");

    // Monday Jan 12, 2026 9:00 PM CST (exact end time cutoff -> advances to Wednesday)
    const monAtCutoff = new Date("2026-01-13T03:00:00Z");
    assert.equal(getNextMeetingDetails(monAtCutoff).dateStr, "Wednesday @ 6:00 PM");
    assert.equal(getNextMeetingDetails(monAtCutoff).eventId, "rec-meeting-wed");

    // Wednesday Jul 15, 2026 8:59 PM CDT (UTC-5 in summer -> still Today (Wednesday))
    const wedSummerBefore = new Date("2026-07-16T01:59:00Z");
    assert.equal(getNextMeetingDetails(wedSummerBefore).dateStr, "Today (Wednesday) @ 6:00 PM");

    // Wednesday Jul 15, 2026 9:01 PM CDT -> advances to Friday
    const wedSummerAfter = new Date("2026-07-16T02:01:00Z");
    assert.equal(getNextMeetingDetails(wedSummerAfter).dateStr, "Friday @ 6:00 PM");
    assert.equal(getNextMeetingDetails(wedSummerAfter).eventId, "rec-meeting-fri");

    // Friday Jan 16, 2026 9:30 PM CST -> wraps across weekend to Monday
    const friAfter = new Date("2026-01-17T03:30:00Z");
    assert.equal(getNextMeetingDetails(friAfter).dateStr, "Monday @ 6:00 PM");
    assert.equal(getNextMeetingDetails(friAfter).eventId, "rec-meeting-mon");

    // Saturday Jan 17, 2026 12:00 PM CST -> Monday
    const saturday = new Date("2026-01-17T18:00:00Z");
    assert.equal(getNextMeetingDetails(saturday).dateStr, "Monday @ 6:00 PM");

    // Sunday Jan 18, 2026 11:00 PM CST (UTC is Monday 05:00Z, Chicago is Sunday!) -> Monday
    const sundayLate = new Date("2026-01-19T05:00:00Z");
    assert.equal(getNextMeetingDetails(sundayLate).dateStr, "Monday @ 6:00 PM");
});

test("getNextMeetingDetails supports non-Mon/Wed/Fri schedules, custom location, and empty schedule", () => {
    const customSchedule: RecurringEvent[] = [
        {
            id: "rec-tue",
            title: "CAD Lab",
            dayOfWeek: "Tuesday",
            time: "6:00 PM - 8:00 PM",
            location: "Science Building 101",
        },
        {
            id: "rec-sat",
            title: "Build Day",
            dayOfWeek: "Saturday",
            time: "10:00 AM - 2:00 PM",
            location: "Robotics Arena",
        },
    ];

    // Tuesday Jan 13, 2026 7:00 PM CST (during CAD Lab)
    const tueDuring = new Date("2026-01-14T01:00:00Z");
    const duringDetails = getNextMeetingDetails(tueDuring, customSchedule);
    assert.equal(duringDetails.eventId, "rec-tue");
    assert.equal(duringDetails.dateStr, "Today (Tuesday) @ 6:00 PM");
    assert.equal(duringDetails.location, "Science Building 101");
    assert.match(duringDetails.text, /at the Science Building 101$/);

    // Tuesday Jan 13, 2026 8:30 PM CST (past 8:00 PM cutoff -> Saturday)
    const tueAfter = new Date("2026-01-14T02:30:00Z");
    const afterDetails = getNextMeetingDetails(tueAfter, customSchedule);
    assert.equal(afterDetails.eventId, "rec-sat");
    assert.equal(afterDetails.dateStr, "Saturday @ 10:00 AM");
    assert.equal(afterDetails.location, "Robotics Arena");

    // Single weekly event past end time wraps 7 days without "Today" prefix
    const onlyTue = [customSchedule[0]];
    const wrapped = getNextMeetingDetails(tueAfter, onlyTue);
    assert.equal(wrapped.dateStr, "Tuesday @ 6:00 PM");
    assert.equal(wrapped.eventId, "rec-tue");

    // Empty recurringEvents falls back gracefully
    const empty = getNextMeetingDetails(tueAfter, []);
    assert.equal(empty.location, DEFAULT_LOCATION);
    assert.equal(empty.link, "/events");
    assert.equal(empty.eventId, "");
});

test("compareProjects and getAvailableSeasons sort seasons and orderIndex properly", () => {
    const sample: Project[] = [
        { id: "a", title: "A", season: "2023-2024", orderIndex: 1, description: "" },
        { id: "b", title: "B", season: "2025-2026", orderIndex: 2, description: "" },
        { id: "c", title: "C", season: "2025-2026", orderIndex: 5, description: "" },
        { id: "d", title: "D", season: "2024-2025", orderIndex: 9, description: "" },
    ];

    const sorted = [...sample].sort(compareProjects);
    assert.deepEqual(
        sorted.map((p) => p.id),
        ["c", "b", "d", "a"]
    );
    assert.deepEqual(getAvailableSeasons(sample), ["All", "2025-2026", "2024-2025", "2023-2024"]);
});

test("getSortedCustomEvents and getSortedRecurringEvents sort chronologically and Mon->Sun", () => {
    const customInput: CustomEvent[] = [
        { id: "late", title: "Late", date: "December 5, 2026", category: "Competition", time: "9:00 AM - 5:00 PM", location: "A" },
        { id: "invalid", title: "TBD", date: "not-a-date", category: "Social", time: "5:00 PM - 6:00 PM", location: "B" },
        { id: "early", title: "Early", date: "September 12, 2026", category: "Workshop", time: "10:00 AM - 4:00 PM", location: "C" },
    ];
    const sortedCustom = getSortedCustomEvents(customInput);
    assert.deepEqual(
        sortedCustom.map((e) => e.id),
        ["early", "late", "invalid"]
    );
    // Does not mutate input
    assert.equal(customInput[0].id, "late");

    const recurringInput: RecurringEvent[] = [
        { id: "sun", title: "Sun", dayOfWeek: "Sunday", time: "1:00 PM - 2:00 PM", location: "A" },
        { id: "wed", title: "Wed", dayOfWeek: "Wednesday", time: "6:00 PM - 9:00 PM", location: "A" },
        { id: "mon", title: "Mon", dayOfWeek: "Monday", time: "6:00 PM - 9:00 PM", location: "A" },
    ];
    const sortedRecurring = getSortedRecurringEvents(recurringInput);
    assert.deepEqual(
        sortedRecurring.map((e) => e.id),
        ["mon", "wed", "sun"]
    );
});

test("seo.ts reads social URLs from locales and formats event schedule times", () => {
    const orgSchema = getOrganizationSchema();
    const orgNode = orgSchema["@graph"].find((n) => n["@type"] === "EducationalOrganization");
    assert.ok(orgNode && "sameAs" in orgNode);
    assert.deepEqual(orgNode.sameAs, [locales.contact.githubUrl, locales.contact.discordUrl]);

    const eventsSchema = getEventsSchema([
        {
            id: "test-evt",
            title: "Morning Workshop",
            dayOfWeek: "Saturday",
            time: "10:30 AM - 2:15 PM",
            location: "Custom Lab",
        },
    ]);
    const item = eventsSchema.itemListElement[0];
    assert.equal(item.eventSchedule.startTime, "10:30");
    assert.equal(item.eventSchedule.endTime, "14:15");
    assert.equal(item.location.name, "Custom Lab");
});

test("codeGenerators produce valid TypeScript, preserve gradYear: 0, indent arrays, and omit stray Donor semicolon", () => {
    const membersCode = generateMembersTs([
        {
            id: "zero-grad",
            name: "Zero Grad",
            role: "Tester",
            subsystems: ["Controls"],
            status: "alumni",
            gradYear: 0,
        },
        {
            id: "undef-grad",
            name: "Undef Grad",
            role: "Tester",
            subsystems: ["Design"],
            status: "active",
            gradYear: undefined,
        },
    ]);
    assertValidTypeScript(membersCode, "members.ts");
    assert.match(membersCode, /gradYear: 0/);
    assert.doesNotMatch(membersCode, /gradYear: undefined/);
    assert.match(membersCode, /\n    \{\n        id: "zero-grad"/);

    const projectsCode = generateProjectsTs(projects.slice(0, 1));
    assertValidTypeScript(projectsCode, "projects.ts");
    assert.match(projectsCode, /\n    \{\n        id: "/);

    const eventsCode = generateEventsTs(
        getSortedRecurringEvents(),
        []
    );
    assertValidTypeScript(eventsCode, "events.ts");
    assert.match(eventsCode, /export function getSortedCustomEvents/);
    assert.match(eventsCode, /export function getSortedRecurringEvents/);

    const donorsCode = generateDonorsTs(donors);
    assertValidTypeScript(donorsCode, "donors.ts");
    assert.doesNotMatch(donorsCode, /export interface Donor \{[^}]*\};/);

    const announcementsCode = generateAnnouncementsTs(true);
    assertValidTypeScript(announcementsCode, "announcements.ts");
    assert.match(announcementsCode, /America\/Chicago/);
    assert.match(announcementsCode, /targetEvent\.location \|\| DEFAULT_LOCATION/);

    const localesCode = generateLocalesTs(locales);
    assertValidTypeScript(localesCode, "locales.ts");

    const featuresCode = generateFeaturesTs(features);
    assertValidTypeScript(featuresCode, "features.ts");
});

test("assetPolicy exports shared raster extensions and web paths", () => {
    assert.equal(getAssetWebPath("assets/members", "test.jpg"), "/assets/members/test.jpg");
    assert.ok(!(ALLOWED_RASTER_EXTENSIONS as readonly string[]).includes(".svg"));
});

test("all local /assets/ and /branding/ paths referenced in data files exist under public/", () => {
    const publicDir = path.join(process.cwd(), "public");
    const assertPublicFile = (webPath: string, context: string) => {
        if (!webPath.startsWith("/assets/") && !webPath.startsWith("/branding/")) return;
        const resolved = path.join(publicDir, webPath.replace(/^\/+/, ""));
        assert.ok(fs.existsSync(resolved), `Missing asset for ${context}: ${webPath} (${resolved})`);
    };

    for (const m of members) {
        if (m.image) assertPublicFile(m.image, `member ${m.id}`);
    }
    for (const p of projects) {
        if (p.image) assertPublicFile(p.image, `project ${p.id}`);
    }
    for (const d of donors) {
        assertPublicFile(getAssetWebPath("assets/donors", d.img), `donor ${d.alt}`);
    }
    for (const f of features) {
        assertPublicFile(getAssetWebPath("assets/features", f), `feature ${f}`);
    }
    assertPublicFile(siteConfig.ogImage, "siteConfig.ogImage");
});
