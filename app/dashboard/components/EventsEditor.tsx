"use client";

import { useState } from "react";
import type { BaseEvent, RecurringEvent, CustomEvent } from "@/app/data/events";
import { DEFAULT_LOCATION, STEM_CENTER_URL } from "@/app/data/events";

interface EventsEditorProps {
    recurringEvents: RecurringEvent[];
    customEvents: CustomEvent[];
    onChange: (recurring: RecurringEvent[], custom: CustomEvent[]) => void;
}

const WEEKDAYS: RecurringEvent["dayOfWeek"][] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const CATEGORIES: CustomEvent["category"][] = ["Competition", "Workshop", "Outreach", "Social"];

export default function EventsEditor({ recurringEvents, customEvents, onChange }: EventsEditorProps) {
    const [activeTab, setActiveTab] = useState<"recurring" | "custom">("recurring");
    const isRecurring = activeTab === "recurring";

    const updateRecurring = (idx: number, patch: Partial<RecurringEvent>) =>
        onChange(recurringEvents.map((e, i) => (i === idx ? { ...e, ...patch } : e)), customEvents);

    const updateCustom = (idx: number, patch: Partial<CustomEvent>) =>
        onChange(recurringEvents, customEvents.map((e, i) => (i === idx ? { ...e, ...patch } : e)));

    const handleAdd = () => {
        const base = { location: DEFAULT_LOCATION, locationUrl: STEM_CENTER_URL };
        if (isRecurring) {
            onChange([...recurringEvents, { ...base, id: `rec-meeting-${crypto.randomUUID().slice(0, 8)}`, title: "General Team Meeting and Collaboration", dayOfWeek: "Thursday", frequency: "Weekly", time: "6:00 PM - 9:00 PM", description: "Work on robot and related systems." }], customEvents);
        } else {
            onChange(recurringEvents, [...customEvents, { ...base, id: `evt-${crypto.randomUUID().slice(0, 8)}`, title: "VEX U Tournament / Workshop", date: "November 15, 2026", category: "Competition", time: "9:00 AM - 5:00 PM", description: "Collegiate competition day." }]);
        }
    };

    const items: BaseEvent[] = isRecurring ? recurringEvents : customEvents;

    return (
        <div className="dash-editor-card flex flex-col gap-6">
            <div className="dash-editor-header">
                <div className="flex gap-2">
                    {([
                        { id: "recurring" as const, label: `Recurring Weekly Meetings (${recurringEvents.length})` },
                        { id: "custom" as const, label: `Upcoming Competitions & Dates (${customEvents.length})` },
                    ]).map((t) => (
                        <button key={t.id} onClick={() => setActiveTab(t.id)} className={`dash-tab px-4 py-2 ${activeTab === t.id ? "dash-tab-active" : "dash-tab-inactive"}`}>
                            {t.label}
                        </button>
                    ))}
                </div>
                <button onClick={handleAdd} className="btn-add px-3 py-2">+ Add {isRecurring ? "Meeting" : "Event"}</button>
            </div>

            <div className="flex flex-col gap-4">
                {!isRecurring && customEvents.length === 0 && (
                    <p className="text-gray-400 text-xs italic py-4">
                        No special upcoming events currently configured. Click &quot;+ Add Event&quot; above to add a competition, workshop, or outreach date.
                    </p>
                )}

                {items.map((evt, idx) => {
                    const patch = (p: Partial<BaseEvent>) => (isRecurring ? updateRecurring(idx, p) : updateCustom(idx, p));
                    const locSpan = isRecurring ? "md:col-span-6" : "md:col-span-4";
                    return (
                        <div key={evt.id || `evt-${idx}`} className="bg-[#1a1a1d] border border-[#2c2c30] p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
                            {isRecurring ? (
                                <>
                                    <div className="md:col-span-3">
                                        <label className="dash-label">Day of Week</label>
                                        <select value={(evt as RecurringEvent).dayOfWeek} onChange={(e) => updateRecurring(idx, { dayOfWeek: e.target.value as RecurringEvent["dayOfWeek"] })} className="dash-input">
                                            {WEEKDAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                                        </select>
                                    </div>
                                    <div className="md:col-span-3">
                                        <label className="dash-label">Time Range</label>
                                        <input type="text" value={evt.time} onChange={(e) => patch({ time: e.target.value })} className="dash-input" />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="md:col-span-3">
                                        <label className="dash-label">Date</label>
                                        <input type="text" value={(evt as CustomEvent).date} onChange={(e) => updateCustom(idx, { date: e.target.value })} placeholder="e.g. November 14, 2026" className="dash-input" />
                                    </div>
                                    <div className="md:col-span-3">
                                        <label className="dash-label">Category</label>
                                        <select value={(evt as CustomEvent).category} onChange={(e) => updateCustom(idx, { category: e.target.value as CustomEvent["category"] })} className="dash-input">
                                            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>
                                </>
                            )}

                            <div className="md:col-span-5">
                                <label className="dash-label">{isRecurring ? "Meeting Title" : "Event Title"}</label>
                                <input type="text" value={evt.title} onChange={(e) => patch({ title: e.target.value })} className="dash-input" />
                            </div>
                            <div className="md:col-span-1 flex items-end justify-end">
                                <button
                                    onClick={() =>
                                        confirm(isRecurring ? "Delete this recurring meeting?" : "Delete this event?") &&
                                        onChange(
                                            isRecurring ? recurringEvents.filter((_, i) => i !== idx) : recurringEvents,
                                            isRecurring ? customEvents : customEvents.filter((_, i) => i !== idx)
                                        )
                                    }
                                    className="dash-delete-btn p-1.5"
                                >
                                    Delete
                                </button>
                            </div>

                            {!isRecurring && (
                                <div className="md:col-span-4">
                                    <label className="dash-label">Time</label>
                                    <input type="text" value={evt.time} onChange={(e) => patch({ time: e.target.value })} className="dash-input" />
                                </div>
                            )}

                            <div className={locSpan}>
                                <label className="dash-label">Location</label>
                                <input type="text" value={evt.location} onChange={(e) => patch({ location: e.target.value })} className="dash-input" />
                            </div>
                            <div className={locSpan}>
                                <label className="dash-label">Location URL</label>
                                <input type="url" value={evt.locationUrl || ""} onChange={(e) => patch({ locationUrl: e.target.value })} placeholder="https://..." className="dash-input font-mono" />
                            </div>
                            <div className="md:col-span-12">
                                <label className="dash-label">{isRecurring ? "Description / Agenda" : "Description"}</label>
                                <input type="text" value={evt.description || ""} onChange={(e) => patch({ description: e.target.value })} className="dash-input" />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
