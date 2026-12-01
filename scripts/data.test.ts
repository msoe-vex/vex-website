import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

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
import siteConfig, { buildPageMetadata, getEventsSchema, getOrganizationSchema } from "../app/data/seo";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import locales from "../app/data/locales";
import { ALLOWED_RASTER_EXTENSIONS, getAssetWebPath, isLocalAssetUrl } from "../app/util/assetPolicy";
import { format24HourTime, parseTimeToMinutes } from "../app/util/time";
import { commitFile, createPullRequest, utf8ToBase64 } from "../app/dashboard/services/githubApi";
import { verifyGitHubAuth } from "../app/dashboard/auth/githubAuth";
import worker from "../cloudflare-worker/src/index";
import { optimizeImageFile } from "./optimizeImages";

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

    const eventsSchema = getEventsSchema(
        [
            {
                id: "test-evt",
                title: "Morning Workshop",
                dayOfWeek: "Saturday",
                time: "10:30 AM - 2:15 PM",
                location: "Custom Lab",
            },
        ],
        [
            {
                id: "comp-1",
                title: "Midwest Regional",
                date: "November 14, 2026",
                category: "Competition",
                time: "9:00 AM - 5:00 PM",
                location: DEFAULT_LOCATION,
            },
        ]
    );
    const recurringItem = eventsSchema.itemListElement[0] as {
        "@type": string;
        eventSchedule: { startTime: string; endTime: string; scheduleTimezone: string };
        location: { name: string; address?: unknown };
    };
    assert.equal(recurringItem["@type"], "EventSeries");
    assert.equal(recurringItem.eventSchedule.startTime, "10:30");
    assert.equal(recurringItem.eventSchedule.endTime, "14:15");
    assert.equal(recurringItem.eventSchedule.scheduleTimezone, "America/Chicago");
    assert.equal(recurringItem.location.name, "Custom Lab");
    assert.equal(recurringItem.location.address, undefined);

    const customItem = eventsSchema.itemListElement[1] as {
        "@type": string;
        startDate: string;
        endDate: string;
        location: { address?: { streetAddress: string } };
    };
    assert.equal(customItem["@type"], "Event");
    assert.equal(customItem.startDate, "2026-11-14T09:00:00");
    assert.equal(customItem.endDate, "2026-11-14T17:00:00");
    assert.equal(customItem.location.address?.streetAddress, "1440 N Market St");

    assert.equal(siteConfig.url, "https://msoevex.com");
    const meta = buildPageMetadata({ title: "Projects", description: "Desc", path: "/projects", noIndex: true });
    assert.equal(meta.alternates?.canonical, "/projects");
    assert.deepEqual(meta.robots, { index: false, follow: false });

    const robotsConfig = robots();
    assert.equal(robotsConfig.sitemap, "https://msoevex.com/sitemap.xml");
    assert.deepEqual((robotsConfig.rules as { disallow?: string[] }).disallow, ["/redirect", "/dashboard"]);

    const sitemapEntries = sitemap();
    assert.deepEqual(
        sitemapEntries.map((e) => e.url),
        ["https://msoevex.com/", "https://msoevex.com/projects", "https://msoevex.com/events", "https://msoevex.com/members"]
    );
});

test("app/data/*.json files exist and match exported data shapes", () => {
    const dataDir = path.join(process.cwd(), "app/data");
    for (const file of ["members.json", "projects.json", "events.json", "announcements.json", "donors.json", "locales.json", "features.json"]) {
        const parsed = JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));
        assert.ok(parsed !== null && typeof parsed === "object", `${file} should parse as JSON object/array`);
    }
    assert.ok(members.length > 0);
    assert.ok(projects.length > 0);
    assert.ok(donors.length > 0);
    assert.ok(features.length > 0);
    assert.ok(locales.contact.emailAddress.includes("@"));
});

test("parseTimeToMinutes, format24HourTime, and utf8ToBase64 handle edge cases", () => {
    assert.equal(parseTimeToMinutes("12:00 AM"), 0);
    assert.equal(parseTimeToMinutes("12:30 PM"), 750);
    assert.equal(parseTimeToMinutes("6:05 PM"), 18 * 60 + 5);
    assert.equal(parseTimeToMinutes("25:00"), null);
    assert.equal(format24HourTime("6:05 PM"), "18:05");
    assert.equal(format24HourTime("12:00 AM"), "00:00");

    const sample = "Raider Robotics 🤖";
    assert.equal(Buffer.from(utf8ToBase64(sample), "base64").toString("utf8"), sample);
});

test("assetPolicy exports shared raster extensions, web paths, and local URL check", () => {
    assert.equal(getAssetWebPath("assets/members", "test.jpg"), "/assets/members/test.jpg");
    assert.ok(!(ALLOWED_RASTER_EXTENSIONS as readonly string[]).includes(".svg"));
    assert.equal(isLocalAssetUrl("data:image/png;base64,abc"), true);
    assert.equal(isLocalAssetUrl("blob:http://localhost/1"), true);
    assert.equal(isLocalAssetUrl("/assets/members/test.jpg"), false);
});

async function withMockFetch(
    handler: (url: string, init?: RequestInit) => Response | Promise<Response>,
    fn: () => Promise<void>
) {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) =>
        Promise.resolve(handler(typeof input === "string" ? input : input.toString(), init));
    try {
        await fn();
    } finally {
        globalThis.fetch = originalFetch;
    }
}

test("cloudflare worker enforces allowed origins, validates code, and exchanges OAuth tokens", async () => {
    const env = { CLIENT_ID: "cid", CLIENT_SECRET: "csecret" };
    const forbidden = await worker.fetch(
        new Request("https://worker.test/token", {
            method: "POST",
            headers: { Origin: "https://evil.example" },
            body: JSON.stringify({ code: "abc" }),
        }),
        env
    );
    assert.equal(forbidden.status, 403);

    const missingCode = await worker.fetch(
        new Request("https://worker.test/token", {
            method: "POST",
            headers: { Origin: "https://msoevex.com", "Content-Type": "application/json" },
            body: JSON.stringify({}),
        }),
        env
    );
    assert.equal(missingCode.status, 400);

    await withMockFetch(
        () =>
            new Response(JSON.stringify({ access_token: "gho_123" }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            }),
        async () => {
            const okRes = await worker.fetch(
                new Request("https://worker.test/token", {
                    method: "POST",
                    headers: { Origin: "https://msoevex.com", "Content-Type": "application/json" },
                    body: JSON.stringify({ code: "code-1" }),
                }),
                env
            );
            assert.equal(okRes.status, 200);
            assert.equal(okRes.headers.get("Access-Control-Allow-Origin"), "https://msoevex.com");
            const body = (await okRes.json()) as { token: string };
            assert.equal(body.token, "gho_123");
        }
    );
});

test("verifyGitHubAuth short-circuits on active org membership and falls back to repo write access", async () => {
    const calls: string[] = [];
    await withMockFetch(
        (url) => {
            calls.push(url);
            if (url.endsWith("/user")) {
                return new Response(JSON.stringify({ login: "officer", id: 1, avatar_url: "", name: null, html_url: "" }), { status: 200 });
            }
            if (url.includes("/user/memberships/orgs/")) {
                return new Response(JSON.stringify({ state: "active" }), { status: 200 });
            }
            return new Response("{}", { status: 404 });
        },
        async () => {
            const status = await verifyGitHubAuth("tok");
            assert.equal(status.isAuthenticated, true);
            assert.equal(status.isAuthorized, true);
            assert.equal(calls.length, 2);
        }
    );

    await withMockFetch(
        (url) => {
            if (url.endsWith("/user")) {
                return new Response(JSON.stringify({ login: "collab", id: 2, avatar_url: "", name: null, html_url: "" }), { status: 200 });
            }
            if (url.includes("/repos/")) {
                return new Response(JSON.stringify({ permissions: { push: true } }), { status: 200 });
            }
            return new Response("{}", { status: 404 });
        },
        async () => {
            const status = await verifyGitHubAuth("tok");
            assert.equal(status.isAuthorized, true);
        }
    );
});

test("commitFile and createPullRequest send expected GitHub API payloads", async () => {
    const requests: { url: string; method: string; body?: string }[] = [];
    await withMockFetch(
        (url, init) => {
            requests.push({ url, method: init?.method || "GET", body: init?.body as string | undefined });
            if ((init?.method || "GET") === "GET") {
                return new Response(JSON.stringify({ sha: "old-sha" }), { status: 200 });
            }
            if (url.endsWith("/pulls")) {
                return new Response(JSON.stringify({ number: 42, html_url: "https://github.com/pr/42", title: "Test", state: "open" }), { status: 201 });
            }
            return new Response(JSON.stringify({ content: { path: "app/data/donors.json" }, commit: { sha: "new-sha" } }), { status: 200 });
        },
        async () => {
            await commitFile("tok", "feat/x", "app/data/donors.json", "[]\n", "Update donors");
            const putReq = requests.find((r) => r.method === "PUT");
            assert.ok(putReq?.body?.includes('"sha":"old-sha"'));
            const pr = await createPullRequest("tok", "feat/x", "PR Title", "Body");
            assert.equal(pr.number, 42);
        }
    );
});

test("optimizeImageFile converts to unique webp filename without clobbering existing webp", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vex-opt-"));
    try {
        const existingWebp = path.join(tmpDir, "photo.webp");
        const newPng = path.join(tmpDir, "photo.png");
        fs.writeFileSync(existingWebp, Buffer.from("existing"));
        const pngBuf = await sharp({
            create: { width: 800, height: 600, channels: 3, background: { r: 197, g: 5, b: 12 } },
        })
            .png()
            .toBuffer();
        fs.writeFileSync(newPng, pngBuf);

        const changed = await optimizeImageFile(newPng, {
            folder: tmpDir,
            maxWidth: 400,
            maxHeight: 400,
            quality: 78,
            skipUnderBytes: 100 * 1024,
            preferWebp: true,
        });
        assert.equal(changed, true);
        assert.equal(fs.existsSync(newPng), false);
        assert.equal(fs.readFileSync(existingWebp, "utf8"), "existing");
        assert.equal(fs.existsSync(path.join(tmpDir, "photo-1.webp")), true);
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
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
