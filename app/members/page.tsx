"use client";

import { useState, useCallback, useMemo } from "react";
import members, { SubsystemRole, MemberStatus, SUBSYSTEM_ROLES } from "@/app/data/members";
import locales from "@/app/data/locales";
import { useHashSelection } from "@/app/util/useHashSelection";
import { MemberCard } from "@/app/components/cards";

export default function MembersPage() {
    const [selectedSubsystem, setSelectedSubsystem] = useState<SubsystemRole | "All">("All");
    const [statusFilter, setStatusFilter] = useState<MemberStatus | "all">("all");

    const onHashSelect = useCallback((targetId: string) => {
        if (members.some((m) => m.id === targetId)) {
            setSelectedSubsystem("All");
            setStatusFilter("all");
        }
    }, []);

    const highlightedId = useHashSelection(onHashSelect);

    const filteredMembers = useMemo(
        () =>
            members
                .filter((member) => {
                    const matchesSubsystem =
                        selectedSubsystem === "All" || member.subsystems.includes(selectedSubsystem);
                    const matchesStatus = statusFilter === "all" || member.status === statusFilter;
                    return matchesSubsystem && matchesStatus;
                })
                .sort((a, b) => {
                    const aIsEboard = a.subsystems.includes("Eboard");
                    const bIsEboard = b.subsystems.includes("Eboard");
                    if (aIsEboard !== bIsEboard) return aIsEboard ? -1 : 1;
                    return a.name.localeCompare(b.name);
                }),
        [selectedSubsystem, statusFilter]
    );

    return (
        <main className="min-h-screen bg-[#0d0d0d] text-white py-16 px-4">
            <div className="max-w-7xl mx-auto flex flex-col gap-10">
                <div className="border-b-2 border-[#2b2b2b] pb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <div className="section-eyebrow-container">
                            <span className="section-diamond" />
                            <span className="section-eyebrow">{locales.members.pageSubtitle}</span>
                        </div>
                        <h1 className="section-title">{locales.members.pageTitle}</h1>
                    </div>
                    <p className="text-gray-400 text-sm max-w-md">{locales.members.pageDescription}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 bg-[#141416] p-4 border border-[#26262b]">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="pub-filter-label">{locales.members.filterSubsystemLabel}</span>
                        {SUBSYSTEM_ROLES.map((sub) => (
                            <button
                                key={sub}
                                onClick={() => setSelectedSubsystem(sub)}
                                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-all clip-chamfer-tag ${
                                    selectedSubsystem === sub
                                        ? "bg-[#c5050c] text-white shadow-md"
                                        : "bg-[#222222] text-gray-300 hover:bg-[#333333] hover:text-white"
                                }`}
                            >
                                {sub}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="pub-filter-label">{locales.members.filterStatusLabel}</span>
                        {(["all", "active", "alumni"] as const).map((stat) => (
                            <button
                                key={stat}
                                onClick={() => setStatusFilter(stat)}
                                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-all clip-chamfer-tag ${
                                    statusFilter === stat
                                        ? "bg-white text-black font-extrabold shadow-md"
                                        : "bg-[#222222] text-gray-400 hover:text-white hover:bg-[#2c2c32]"
                                }`}
                            >
                                {stat}
                            </button>
                        ))}
                    </div>
                </div>

                {filteredMembers.length === 0 && (
                    <div className="text-center py-16 text-gray-400 border border-dashed border-[#333333] p-8">
                        {locales.members.emptyFilterText}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredMembers.map((member, index) => (
                        <MemberCard
                            key={member.id}
                            member={member}
                            isSelected={highlightedId === member.id}
                            showLinks
                            eagerImage={index < 3}
                        />
                    ))}
                </div>
            </div>
        </main>
    );
}
