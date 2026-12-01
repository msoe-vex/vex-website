"use client";

import { useState } from "react";
import { locales as defaultLocales } from "@/app/data/locales";

type LocalesType = typeof defaultLocales;
type SectionId = "contact" | "mission" | "branding" | "sections" | "footer";

interface LocalesEditorProps {
    locales: LocalesType;
    onChange: (updated: LocalesType) => void;
}

interface FieldSpec {
    path: string[];
    label: string;
    kind?: "text" | "url" | "email" | "textarea";
    rows?: number;
    mono?: boolean;
    full?: boolean;
    placeholder?: string;
}

const SECTION_TABS: { id: SectionId; label: string }[] = [
    { id: "contact", label: "Social & Contact" },
    { id: "mission", label: "Mission & Pillars" },
    { id: "branding", label: "Branding" },
    { id: "sections", label: "Page Copy" },
    { id: "footer", label: "Footer & Legal" },
];

const CONTACT_FIELDS: FieldSpec[] = [
    { path: ["contact", "heading"], label: "Section Heading" },
    { path: ["contact", "sectionSubtitle"], label: "Section Subtitle" },
    { path: ["contact", "description"], label: "Section Description", kind: "textarea", rows: 2, full: true },
];

const CHANNELS = [
    { name: "Discord", dotClass: "bg-[#5865F2]", urlLabel: "Invite Link", urlType: "url" as const, urlKey: "discordUrl", btnKey: "discordButton" },
    { name: "Email Contact", dotClass: "bg-[#c5050c]", urlLabel: "Email Address", urlType: "email" as const, urlKey: "emailAddress", btnKey: "emailButton" },
    { name: "GitHub Page", dotClass: "bg-gray-400", urlLabel: "Organization URL", urlType: "url" as const, urlKey: "githubUrl", btnKey: "githubButton" },
];

const DONATION_CTA_FIELDS: FieldSpec[] = [
    { path: ["donors", "ctaButton"], label: "Donor Button Label", placeholder: "Become a Donor →" },
    { path: ["donors", "donorSubject"], label: "Donation Email Subject Line", placeholder: "Donation Inquiry" },
];

const MISSION_FIELDS: FieldSpec[] = [
    { path: ["mission", "title"], label: "Mission Section Title", full: true },
    { path: ["mission", "statement"], label: "Mission Statement Paragraph", kind: "textarea", rows: 4, full: true },
];

const SECTION_FIELDS: Record<"branding" | "sections" | "footer", FieldSpec[]> = {
    branding: [
        { path: ["branding", "teamName"], label: "Team Name" },
        { path: ["branding", "shortName"], label: "Short Name" },
        { path: ["branding", "institution"], label: "Institution Name" },
        { path: ["branding", "institutionAbbr"], label: "Institution Abbreviation" },
        { path: ["branding", "tagline"], label: "Tagline", full: true },
    ],
    sections: [
        { path: ["projects", "pageDescription"], label: "Projects Page Description", kind: "textarea", rows: 3 },
        { path: ["members", "pageDescription"], label: "Members Page Description", kind: "textarea", rows: 3 },
        { path: ["donors", "sectionSubtitle"], label: "Donors Section Subtitle" },
        { path: ["donors", "sectionTitle"], label: "Donors Section Title" },
        { path: ["donors", "description"], label: "Donors Section Description (Homepage)", kind: "textarea", rows: 2, full: true },
        { path: ["donors", "longDescription"], label: "Donors Long Description", kind: "textarea", rows: 3, full: true },
        { path: ["events", "pageTitle"], label: "Events Page Title" },
        { path: ["events", "emptyEventsText"], label: "Events Empty State Text", full: true },
    ],
    footer: [
        { path: ["footer", "raiderCopyright"], label: "Raider Robotics Copyright Notice" },
        { path: ["footer", "msoeCopyright"], label: "Institution Copyright Notice" },
        { path: ["footer", "vexDisclaimer"], label: "VEX Trademark Disclaimer", full: true },
        { path: ["footer", "creatorName"], label: "Site Creator Name" },
        { path: ["footer", "creatorHandle"], label: "Creator Handle (e.g. @Akiisqt)" },
        { path: ["footer", "creatorUrl"], label: "Creator Portfolio / GitHub URL", kind: "url", mono: true, full: true },
    ],
};

function getAtPath(obj: Record<string, unknown>, path: string[]): string {
    let cur: unknown = obj;
    for (const key of path) cur = (cur as Record<string, unknown>)[key];
    return String(cur ?? "");
}

function setAtPath<T extends Record<string, unknown>>(obj: T, path: string[], value: unknown): T {
    if (path.length === 0) return value as T;
    const [head, ...rest] = path;
    return {
        ...obj,
        [head]: rest.length === 0 ? value : setAtPath(obj[head] as Record<string, unknown>, rest, value),
    };
}

export default function LocalesEditor({ locales, onChange }: LocalesEditorProps) {
    const [activeSection, setActiveSection] = useState<SectionId>("contact");

    const updateNested = (path: string[], value: unknown) => {
        onChange(setAtPath(locales as unknown as Record<string, unknown>, path, value) as LocalesType);
    };

    const renderFieldGrid = (fields: FieldSpec[]) => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fields.map((field) => {
                const value = getAtPath(locales as unknown as Record<string, unknown>, field.path);
                const cls = `dash-input${field.mono ? " font-mono" : ""}`;
                return (
                    <div key={field.path.join(".")} className={field.full ? "md:col-span-2" : undefined}>
                        <label className="dash-label">{field.label}</label>
                        {field.kind === "textarea" ? (
                            <textarea
                                rows={field.rows ?? 3}
                                value={value}
                                onChange={(e) => updateNested(field.path, e.target.value)}
                                className={cls}
                            />
                        ) : (
                            <input
                                type={field.kind ?? "text"}
                                value={value}
                                placeholder={field.placeholder}
                                onChange={(e) => updateNested(field.path, e.target.value)}
                                className={cls}
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );

    return (
        <div className="dash-editor-card flex flex-col gap-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#2b2b2b] pb-4 gap-4">
                <div>
                    <h2 className="text-base font-black uppercase tracking-tight text-white">
                        Website Copy &amp; Social Settings
                    </h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                        Customize Discord, email, GitHub links, mission pillars, hero branding, and footer copy.
                    </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {SECTION_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveSection(tab.id)}
                            className={`dash-tab px-3 py-1.5 ${
                                activeSection === tab.id ? "dash-tab-active" : "dash-tab-inactive"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {activeSection === "contact" && (
                <div className="flex flex-col gap-5">
                    {renderFieldGrid(CONTACT_FIELDS)}

                    <div className="border-t border-[#26262a] pt-4">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#c5050c] block mb-3">
                            Direct Social &amp; Communication Channels
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {CHANNELS.map((ch) => (
                                <div key={ch.name} className="dash-channel-card">
                                    <div className="flex items-center gap-2">
                                        <span className={`w-2.5 h-2.5 rounded-full ${ch.dotClass}`} />
                                        <span className="text-xs font-bold uppercase text-white">{ch.name}</span>
                                    </div>
                                    <div>
                                        <label className="dash-label">{ch.urlLabel}</label>
                                        <input
                                            type={ch.urlType}
                                            value={locales.contact[ch.urlKey as keyof typeof locales.contact]}
                                            onChange={(e) => updateNested(["contact", ch.urlKey], e.target.value)}
                                            className="dash-input font-mono"
                                        />
                                    </div>
                                    <div>
                                        <label className="dash-label">Button Text</label>
                                        <input
                                            type="text"
                                            value={locales.contact[ch.btnKey as keyof typeof locales.contact]}
                                            onChange={(e) => updateNested(["contact", ch.btnKey], e.target.value)}
                                            className="dash-input"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="border-t border-[#26262a] pt-4">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#c5050c] block mb-1">
                            Donation Call-To-Action (Donors Section)
                        </span>
                        <p className="text-[11px] text-gray-400 mb-3">
                            Configures the donation inquiry email button shown on the homepage donors scroller. It automatically addresses inquiries to your configured email above.
                        </p>
                        {renderFieldGrid(DONATION_CTA_FIELDS)}
                    </div>
                </div>
            )}

            {activeSection === "mission" && (
                <div className="flex flex-col gap-5">
                    {renderFieldGrid(MISSION_FIELDS)}
                    <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-2">
                            The Three Engineering Pillars
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {locales.mission.pillars.map((pillar, idx) => (
                                <div key={idx} className="bg-[#1a1a1d] border border-[#2e2e32] p-4 flex flex-col gap-2">
                                    <span className="text-xs font-mono font-bold text-[#c5050c]">
                                        Pillar #{pillar.number}
                                    </span>
                                    <input
                                        type="text"
                                        value={pillar.label}
                                        onChange={(e) => {
                                            const next = [...locales.mission.pillars];
                                            next[idx] = { ...pillar, label: e.target.value };
                                            updateNested(["mission", "pillars"], next);
                                        }}
                                        className="dash-input font-bold"
                                    />
                                    <textarea
                                        rows={3}
                                        value={pillar.description}
                                        onChange={(e) => {
                                            const next = [...locales.mission.pillars];
                                            next[idx] = { ...pillar, description: e.target.value };
                                            updateNested(["mission", "pillars"], next);
                                        }}
                                        className="dash-textarea"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {(activeSection === "branding" || activeSection === "sections" || activeSection === "footer") &&
                renderFieldGrid(SECTION_FIELDS[activeSection])}
        </div>
    );
}
