"use client";

import { useState } from "react";
import type { BaseEvent, RecurringEvent, CustomEvent } from "@/app/data/events";
import { DEFAULT_LOCATION, STEM_CENTER_URL } from "@/app/data/events";

interface EventsEditorProps {
    recurringEvents: RecurringEvent[];
    customEvents: CustomEvent[];
    onChange: (recurring: RecurringEvent[], custom: CustomEvent[]) => void;
}

const WEEKDAYS: RecurringEvent["dayOfWeek"][] = [
    "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
];
const CATEGORIES: CustomEvent["category"][] = ["Competition", "Workshop", "Outreach", "Social"];

function SharedEventFields({
    event,
    colSpan,
    descriptionLabel,
    onPatch,
}: {
    event: BaseEvent;
    colSpan: "md:col-span-6" | "md:col-span-4";
    descriptionLabel: string;
    onPatch: (patch: Partial<BaseEvent>) => void;
}) {
    return (
        <>
            <div className={colSpan}>
                <label className="dash-label">Location</label>
                <input
                    type="text"
                    value={event.location}
                    onChange={(e) => onPatch({ location: e.target.value })}
                    className="dash-input"
                />
            </div>
            <div className={colSpan}>
                <label className="dash-label">Location URL</label>
                <input
                    type="url"
                    value={event.locationUrl || ""}
                    onChange={(e) => onPatch({ locationUrl: e.target.value })}
                    placeholder="https://..."
                    className="dash-input font-mono"
                />
            </div>
            <div className="md:col-span-12">
                <label className="dash-label">{descriptionLabel}</label>
                <input
                    type="text"
                    value={event.description || ""}
                    onChange={(e) => onPatch({ description: e.target.value })}
                    className="dash-input"
                />
            </div>
        </>
    );
}

export default function EventsEditor({ recurringEvents, customEvents, onChange }: EventsEditorProps) {
    const [activeTab, setActiveTab] = useState<"recurring" | "custom">("recurring");

    const updateAt = <T,>(list: T[], idx: number, patch: Partial<T>): T[] =>
        list.map((item, i) => (i === idx ? { ...item, ...patch } : item));

    const handleAdd = () => {
        if (activeTab === "recurring") {
            const newEvt: RecurringEvent = {
                id: `rec-meeting-${crypto.randomUUID().slice(0, 8)}`,
                title: "General Team Meeting and Collaboration",
                dayOfWeek: "Thursday",
                frequency: "Weekly",
                time: "6:00 PM - 9:00 PM",
                location: DEFAULT_LOCATION,
                locationUrl: STEM_CENTER_URL,
                description: "Work on robot and related systems.",
            };
            onChange([...recurringEvents, newEvt], customEvents);
        } else {
            const newEvt: CustomEvent = {
                id: `evt-${crypto.randomUUID().slice(0, 8)}`,
                title: "VEX U Tournament / Workshop",
                date: "November 15, 2026",
                category: "Competition",
                time: "9:00 AM - 5:00 PM",
                location: DEFAULT_LOCATION,
                locationUrl: STEM_CENTER_URL,
                description: "Collegiate competition day.",
            };
            onChange(recurringEvents, [...customEvents, newEvt]);
        }
    };

    return (
        <div className="dash-editor-card flex flex-col gap-6">
            <div className="dash-editor-header">
                <div className="flex gap-2">
                    <button
                        onClick={() => setActiveTab("recurring")}
                        className={`dash-tab px-4 py-2 ${activeTab === "recurring" ? "dash-tab-active" : "dash-tab-inactive"}`}
                    >
                        Recurring Weekly Meetings ({recurringEvents.length})
                    </button>
                    <button
                        onClick={() => setActiveTab("custom")}
                        className={`dash-tab px-4 py-2 ${activeTab === "custom" ? "dash-tab-active" : "dash-tab-inactive"}`}
                    >
                        Upcoming Competitions &amp; Dates ({customEvents.length})
                    </button>
                </div>

                <button onClick={handleAdd} className="btn-add px-3 py-2">
                    + Add {activeTab === "recurring" ? "Meeting" : "Event"}
                </button>
            </div>

            {activeTab === "recurring" && (
                <div className="flex flex-col gap-4">
                    {recurringEvents.map((evt, idx) => (
                        <div key={evt.id || `rec-evt-${idx}`} className="bg-[#1a1a1d] border border-[#2c2c30] p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
                            <div className="md:col-span-3">
                                <label className="dash-label">Day of Week</label>
                                <select
                                    value={evt.dayOfWeek}
                                    onChange={(e) =>
                                        onChange(updateAt(recurringEvents, idx, { dayOfWeek: e.target.value as RecurringEvent["dayOfWeek"] }), customEvents)
                                    }
                                    className="dash-input"
                                >
                                    {WEEKDAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                                </select>
                            </div>
                            <div className="md:col-span-3">
                                <label className="dash-label">Time Range</label>
                                <input
                                    type="text"
                                    value={evt.time}
                                    onChange={(e) => onChange(updateAt(recurringEvents, idx, { time: e.target.value }), customEvents)}
                                    className="dash-input"
                                />
                            </div>
                            <div className="md:col-span-5">
                                <label className="dash-label">Meeting Title</label>
                                <input
                                    type="text"
                                    value={evt.title}
                                    onChange={(e) => onChange(updateAt(recurringEvents, idx, { title: e.target.value }), customEvents)}
                                    className="dash-input"
                                />
                            </div>
                            <div className="md:col-span-1 flex items-end justify-end">
                                <button
                                    onClick={() => confirm("Delete this recurring meeting?") && onChange(recurringEvents.filter((_, i) => i !== idx), customEvents)}
                                    className="dash-delete-btn p-1.5"
                                >
                                    Delete
                                </button>
                            </div>
                            <SharedEventFields
                                event={evt}
                                colSpan="md:col-span-6"
                                descriptionLabel="Description / Agenda"
                                onPatch={(patch) => onChange(updateAt<RecurringEvent>(recurringEvents, idx, patch), customEvents)}
                            />
                        </div>
                    ))}
                </div>
            )}

            {activeTab === "custom" && (
                <div className="flex flex-col gap-4">
                    {customEvents.length === 0 && (
                        <p className="text-gray-400 text-xs italic py-4">
                            No special upcoming events currently configured. Click &quot;+ Add Event&quot; above to add a competition, workshop, or outreach date.
                        </p>
                    )}
                    {customEvents.map((evt, idx) => (
                        <div key={evt.id || `cust-evt-${idx}`} className="bg-[#1a1a1d] border border-[#2c2c30] p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
                            <div className="md:col-span-3">
                                <label className="dash-label">Date</label>
                                <input
                                    type="text"
                                    value={evt.date}
                                    onChange={(e) => onChange(recurringEvents, updateAt(customEvents, idx, { date: e.target.value }))}
                                    placeholder="e.g. November 14, 2026"
                                    className="dash-input"
                                />
                            </div>
                            <div className="md:col-span-3">
                                <label className="dash-label">Category</label>
                                <select
                                    value={evt.category}
                                    onChange={(e) =>
                                        onChange(recurringEvents, updateAt(customEvents, idx, { category: e.target.value as CustomEvent["category"] }))
                                    }
                                    className="dash-input"
                                >
                                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div className="md:col-span-5">
                                <label className="dash-label">Event Title</label>
                                <input
                                    type="text"
                                    value={evt.title}
                                    onChange={(e) => onChange(recurringEvents, updateAt(customEvents, idx, { title: e.target.value }))}
                                    className="dash-input"
                                />
                            </div>
                            <div className="md:col-span-1 flex items-end justify-end">
                                <button
                                    onClick={() => confirm("Delete this event?") && onChange(recurringEvents, customEvents.filter((_, i) => i !== idx))}
                                    className="dash-delete-btn p-1.5"
                                >
                                    Delete
                                </button>
                            </div>
                            <div className="md:col-span-4">
                                <label className="dash-label">Time</label>
                                <input
                                    type="text"
                                    value={evt.time}
                                    onChange={(e) => onChange(recurringEvents, updateAt(customEvents, idx, { time: e.target.value }))}
                                    className="dash-input"
                                />
                            </div>
                            <SharedEventFields
                                event={evt}
                                colSpan="md:col-span-4"
                                descriptionLabel="Description"
                                onPatch={(patch) => onChange(recurringEvents, updateAt<CustomEvent>(customEvents, idx, patch))}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
