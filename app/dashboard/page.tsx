"use client";

import { useState, useEffect, useMemo, useCallback, useRef, useSyncExternalStore } from "react";
import initialMembers, { Member } from "@/app/data/members";
import initialProjects, { Project } from "@/app/data/projects";
import { recurringEvents as initRecurring, customEvents as initCustom, RecurringEvent, CustomEvent } from "@/app/data/events";
import { meetingAnnouncement as initAnnouncement } from "@/app/data/announcements";
import initialDonors, { Donor } from "@/app/data/donors";
import initialLocales, { locales as rawLocales } from "@/app/data/locales";
import initialFeatures from "@/app/data/features";

import {
    getStoredToken,
    saveStoredToken,
    clearStoredToken,
    verifyGitHubAuth,
    exchangeOAuthCode,
    AuthStatus,
    TARGET_ORG,
    OAUTH_STATE_KEY,
} from "./auth/githubAuth";
import { getAssetWebPath } from "@/app/util/assetPolicy";

import DashboardHeader from "./components/DashboardHeader";
import AuthGate from "./components/AuthGate";
import MembersEditor from "./components/MembersEditor";
import ProjectsEditor from "./components/ProjectsEditor";
import EventsEditor from "./components/EventsEditor";
import AnnouncementsEditor from "./components/AnnouncementsEditor";
import DonorsEditor from "./components/DonorsEditor";
import LocalesEditor from "./components/LocalesEditor";
import FeaturesEditor from "./components/FeaturesEditor";
import DiffReviewModal, { PendingFileChange } from "./components/DiffReviewModal";
import type { PendingUpload } from "./components/ImageUploader";

const emptySubscribe = () => () => {};
const useIsClient = () => useSyncExternalStore(emptySubscribe, () => true, () => false);

type DashboardTab = "members" | "projects" | "events" | "announcements" | "donors" | "locales" | "features";

interface SiteData {
    members: Member[];
    projects: Project[];
    recurringEvents: RecurringEvent[];
    customEvents: CustomEvent[];
    showBanner: boolean;
    donors: Donor[];
    locales: typeof rawLocales;
    features: string[];
}

const INITIAL_SITE_DATA: SiteData = {
    members: initialMembers,
    projects: initialProjects,
    recurringEvents: initRecurring,
    customEvents: initCustom,
    showBanner: initAnnouncement.show,
    donors: initialDonors,
    locales: initialLocales,
    features: initialFeatures,
};

const UNAUTH_STATE: AuthStatus = { isAuthenticated: false, isAuthorized: false, user: null, orgName: TARGET_ORG, loading: false };
const toJson = (value: unknown) => `${JSON.stringify(value, null, 4)}\n`;
const featurePathOf = (filename: string) => `public${getAssetWebPath("assets/features", filename)}`;

const DATA_FILE_CONFIGS: {
    filePath: string;
    isDirty: (data: SiteData, baseline: SiteData) => boolean;
    describe: (data: SiteData) => string;
    serialize: (data: SiteData) => string;
}[] = [
    {
        filePath: "app/data/members.json",
        isDirty: (d, b) => JSON.stringify(d.members) !== JSON.stringify(b.members),
        describe: (d) => `Updated team roster (${d.members.length} members)`,
        serialize: (d) =>
            toJson(
                d.members.map(({ id, name, role, subsystems, status, gradYear, major, image, github, linkedin, contributions }) => ({
                    id, name, role, subsystems, status,
                    ...(gradYear !== undefined && !Number.isNaN(gradYear) ? { gradYear } : {}),
                    ...(major ? { major } : {}),
                    ...(image ? { image } : {}),
                    ...(github ? { github } : {}),
                    ...(linkedin ? { linkedin } : {}),
                    ...(contributions ? { contributions } : {}),
                }))
            ),
    },
    {
        filePath: "app/data/projects.json",
        isDirty: (d, b) => JSON.stringify(d.projects) !== JSON.stringify(b.projects),
        describe: (d) => `Updated robot catalog (${d.projects.length} projects)`,
        serialize: (d) =>
            toJson(
                d.projects.map(({ id, title, season, orderIndex, description, image, githubUrl, awards, highlights }) => ({
                    id, title, season, orderIndex, description,
                    ...(image ? { image } : {}),
                    ...(githubUrl ? { githubUrl } : {}),
                    ...(awards?.length ? { awards } : {}),
                    ...(highlights?.length ? { highlights } : {}),
                }))
            ),
    },
    {
        filePath: "app/data/events.json",
        isDirty: (d, b) =>
            JSON.stringify(d.recurringEvents) !== JSON.stringify(b.recurringEvents) ||
            JSON.stringify(d.customEvents) !== JSON.stringify(b.customEvents),
        describe: (d) => `Updated events & meetings (${d.recurringEvents.length} recurring, ${d.customEvents.length} custom)`,
        serialize: (d) => toJson({ recurringEvents: d.recurringEvents, customEvents: d.customEvents }),
    },
    {
        filePath: "app/data/announcements.json",
        isDirty: (d, b) => d.showBanner !== b.showBanner,
        describe: (d) => `Updated meeting banner visibility (show: ${d.showBanner})`,
        serialize: (d) => toJson({ show: d.showBanner }),
    },
    {
        filePath: "app/data/donors.json",
        isDirty: (d, b) => JSON.stringify(d.donors) !== JSON.stringify(b.donors),
        describe: (d) => `Updated donors (${d.donors.length} donors)`,
        serialize: (d) => toJson(d.donors),
    },
    {
        filePath: "app/data/locales.json",
        isDirty: (d, b) => JSON.stringify(d.locales) !== JSON.stringify(b.locales),
        describe: () => "Updated site copy and mission texts",
        serialize: (d) => toJson(d.locales),
    },
    {
        filePath: "app/data/features.json",
        isDirty: (d, b) => JSON.stringify(d.features) !== JSON.stringify(b.features),
        describe: (d) => `Updated homepage hero feature photos (${d.features.length} images)`,
        serialize: (d) => toJson([...d.features].sort()),
    },
];

export default function DashboardPage() {
    const isClient = useIsClient();
    const [auth, setAuth] = useState<AuthStatus>({ ...UNAUTH_STATE, loading: true });
    const [token, setToken] = useState<string>("");
    const [activeTab, setActiveTab] = useState<DashboardTab>("members");
    const [data, setData] = useState<SiteData>(() => structuredClone(INITIAL_SITE_DATA));
    const [baseline, setBaseline] = useState<SiteData>(() => structuredClone(INITIAL_SITE_DATA));
    const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
    const [pendingDeletes, setPendingDeletes] = useState<string[]>([]);
    const [isReviewOpen, setIsReviewOpen] = useState(false);
    const [discardCounter, setDiscardCounter] = useState(0);
    const authCheckInitiated = useRef(false);

    const applyAuthToken = useCallback(async (candidate: string, persist: boolean) => {
        const res = await verifyGitHubAuth(candidate);
        if (res.isAuthenticated && res.isAuthorized) {
            if (persist) saveStoredToken(candidate);
            setToken(candidate);
        } else if (!res.isAuthenticated && !persist) {
            clearStoredToken();
        }
        setAuth({ ...res, loading: false });
        return res;
    }, []);

    useEffect(() => {
        if (authCheckInitiated.current) return;
        authCheckInitiated.current = true;

        const checkAuth = async () => {
            const urlParams = new URLSearchParams(window.location.search);
            const code = urlParams.get("code");
            const returnedState = urlParams.get("state");

            if (code) {
                window.history.replaceState({}, document.title, window.location.pathname);
                const expectedState = sessionStorage.getItem(OAUTH_STATE_KEY);
                sessionStorage.removeItem(OAUTH_STATE_KEY);

                if (!expectedState || !returnedState || returnedState !== expectedState) {
                    setAuth({ ...UNAUTH_STATE, error: "OAuth state mismatch. Please try signing in again." });
                    return;
                }

                try {
                    await applyAuthToken(await exchangeOAuthCode(code), true);
                } catch (err: unknown) {
                    const stored = getStoredToken();
                    if (stored && (await applyAuthToken(stored, false).catch(() => null))?.isAuthenticated) return;
                    setAuth({ ...UNAUTH_STATE, error: err instanceof Error ? err.message : "GitHub OAuth failed" });
                }
                return;
            }

            const stored = getStoredToken();
            if (stored) await applyAuthToken(stored, false);
            else setAuth((prev) => ({ ...prev, loading: false }));
        };

        checkAuth();
    }, [applyAuthToken]);

    const handleLogin = async (newToken: string) => {
        setAuth((prev) => ({ ...prev, loading: true, error: undefined }));
        await applyAuthToken(newToken, true);
    };

    const handleSignOut = () => {
        clearStoredToken();
        setToken("");
        setAuth(UNAUTH_STATE);
    };

    const recordUpload = useCallback((upload?: PendingUpload) => {
        if (!upload) return;
        setPendingUploads((prev) => [...prev.filter((u) => u.targetPath !== upload.targetPath), upload]);
    }, []);

    const dirtyConfigs = useMemo(() => DATA_FILE_CONFIGS.filter((cfg) => cfg.isDirty(data, baseline)), [data, baseline]);

    const pendingChanges = useMemo<PendingFileChange[]>(
        () =>
            isReviewOpen
                ? dirtyConfigs.map((cfg) => ({
                      filePath: cfg.filePath,
                      description: cfg.describe(data),
                      generatedContent: cfg.serialize(data),
                  }))
                : [],
        [isReviewOpen, dirtyConfigs, data]
    );

    const activeUploads = useMemo(
        () =>
            pendingUploads.filter((u) => {
                const webPath = u.targetPath.replace(/^public/, "");
                return (
                    data.members.some((m) => m.image === webPath) ||
                    data.projects.some((p) => p.image === webPath) ||
                    data.donors.some(
                        (d) =>
                            d.img === webPath ||
                            getAssetWebPath("assets/donors", d.img) === webPath ||
                            d.img === webPath.replace(/^\/assets\/donors\//, "")
                    ) ||
                    data.features.some((f) => featurePathOf(f) === u.targetPath)
                );
            }),
        [pendingUploads, data]
    );

    const totalModifiedCount = dirtyConfigs.length + activeUploads.length + pendingDeletes.length;

    useEffect(() => {
        if (totalModifiedCount <= 0) return;
        const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, [totalModifiedCount]);

    if (!isClient || auth.loading) {
        return (
            <main className="min-h-screen bg-[#0d0d0d] flex items-center justify-center text-white">
                <div className="flex flex-col items-center gap-3">
                    <span className="animate-spin inline-block w-8 h-8 border-4 border-[#c5050c] border-t-transparent rounded-full" />
                    <span className="text-xs uppercase font-bold tracking-widest text-gray-400">Checking Organization Access...</span>
                </div>
            </main>
        );
    }

    if (!auth.isAuthenticated || !auth.isAuthorized || !auth.user) {
        return <AuthGate onLogin={handleLogin} loading={Boolean(auth.loading)} error={auth.error} />;
    }

    const tabs: { id: DashboardTab; label: string; count?: number }[] = [
        { id: "members", label: "Team Members", count: data.members.length },
        { id: "projects", label: "Robots & Projects", count: data.projects.length },
        { id: "features", label: "Hero Features", count: data.features.length },
        { id: "events", label: "Calendar & Meetings", count: data.recurringEvents.length + data.customEvents.length },
        { id: "announcements", label: "Meeting Banner", count: data.showBanner ? 1 : 0 },
        { id: "donors", label: "Donors", count: data.donors.length },
        { id: "locales", label: "Site Copy (Locales)" },
    ];

    const addOrRestoreFeature = (filename: string, upload?: PendingUpload) => {
        setData((prev) => (prev.features.includes(filename) ? prev : { ...prev, features: [...prev.features, filename] }));
        setPendingDeletes((prev) => prev.filter((p) => p !== featurePathOf(filename)));
        recordUpload(upload);
    };

    return (
        <main className="min-h-screen bg-[#0d0d0d] text-white flex flex-col">
            <DashboardHeader
                user={auth.user}
                onSignOut={handleSignOut}
                modifiedCount={totalModifiedCount}
                onOpenReview={() => setIsReviewOpen(true)}
                onDiscard={() => {
                    setData(structuredClone(baseline));
                    setPendingUploads([]);
                    setPendingDeletes([]);
                    setDiscardCounter((prev) => prev + 1);
                }}
            />

            <div className="bg-[#111113] border-b border-[#2b2b2b] px-4 sm:px-6">
                <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto py-2">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 flex-shrink-0 cursor-pointer border-b-2 ${
                                activeTab === tab.id ? "border-[#c5050c] text-white bg-[#1a1a1d]" : "border-transparent text-gray-400 hover:text-white hover:bg-[#161618]"
                            }`}
                        >
                            <span>{tab.label}</span>
                            {tab.count !== undefined && <span className="text-[10px] bg-[#26262a] text-gray-400 px-1.5 py-0.2 rounded-full font-mono">{tab.count}</span>}
                        </button>
                    ))}
                </div>
            </div>

            <div key={`dashboard-content-${discardCounter}`} className="flex-1 max-w-7xl mx-auto w-full p-4 sm:p-6">
                {activeTab === "members" && (
                    <MembersEditor members={data.members} pendingUploads={pendingUploads} onChange={(members, u) => { setData((p) => ({ ...p, members })); recordUpload(u); }} />
                )}
                {activeTab === "projects" && (
                    <ProjectsEditor projects={data.projects} pendingUploads={pendingUploads} onChange={(projects, u) => { setData((p) => ({ ...p, projects })); recordUpload(u); }} />
                )}
                {activeTab === "features" && (
                    <FeaturesEditor
                        features={data.features}
                        pendingUploads={pendingUploads}
                        pendingDeletes={pendingDeletes}
                        onAddImage={addOrRestoreFeature}
                        onRestoreImage={addOrRestoreFeature}
                        onRemoveImage={(filename) => {
                            setData((prev) => ({ ...prev, features: prev.features.filter((f) => f !== filename) }));
                            const deletePath = featurePathOf(filename);
                            if (baseline.features.includes(filename)) {
                                setPendingDeletes((prev) => (prev.includes(deletePath) ? prev : [...prev, deletePath]));
                            } else {
                                setPendingUploads((prev) => prev.filter((u) => u.targetPath !== deletePath));
                            }
                        }}
                    />
                )}
                {activeTab === "events" && (
                    <EventsEditor recurringEvents={data.recurringEvents} customEvents={data.customEvents} onChange={(recurringEvents, customEvents) => setData((p) => ({ ...p, recurringEvents, customEvents }))} />
                )}
                {activeTab === "announcements" && (
                    <AnnouncementsEditor showBanner={data.showBanner} onChange={(showBanner) => setData((p) => ({ ...p, showBanner }))} />
                )}
                {activeTab === "donors" && (
                    <DonorsEditor donors={data.donors} pendingUploads={pendingUploads} onChange={(donors, u) => { setData((p) => ({ ...p, donors })); recordUpload(u); }} />
                )}
                {activeTab === "locales" && (
                    <LocalesEditor locales={data.locales} onChange={(locales) => setData((p) => ({ ...p, locales }))} />
                )}
            </div>

            {isReviewOpen && (
                <DiffReviewModal
                    onClose={() => setIsReviewOpen(false)}
                    token={token}
                    pendingChanges={pendingChanges}
                    pendingUploads={activeUploads}
                    pendingDeletes={pendingDeletes}
                    onPrCreatedSuccess={() => {
                        setBaseline(structuredClone(data));
                        setPendingUploads([]);
                        setPendingDeletes([]);
                    }}
                />
            )}
        </main>
    );
}
