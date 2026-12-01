"use client";

import { useSyncExternalStore } from "react";
import members, { Member } from "@/app/data/members";
import locales from "@/app/data/locales";
import Image from "next/image";
import Link from "next/link";

function getActiveEboard(): Member[] {
    return members.filter((m) => m.subsystems.includes("Eboard") && m.status === "active");
}

const initialEboard = getActiveEboard().slice(0, 3);
let clientShuffledEboard: Member[] | null = null;

function subscribe() {
    return () => {};
}

function getClientSnapshot(): Member[] {
    if (!clientShuffledEboard) {
        const active = getActiveEboard();
        clientShuffledEboard = [...active].sort(() => 0.5 - Math.random()).slice(0, 3);
    }
    return clientShuffledEboard;
}

function getServerSnapshot(): Member[] {
    return initialEboard;
}

/**
 * Renders a preview section on the home page highlighting 3 active Eboard members.
 * Uses useSyncExternalStore to guarantee SSR hydration parity while cleanly shuffling on the client.
 */
export default function MemberPreview() {
    const eboardList = useSyncExternalStore(
        subscribe,
        getClientSnapshot,
        getServerSnapshot
    );

    if (eboardList.length === 0) return null;

    return (
        <section id="members-preview" className="py-8 px-4 bg-[#0d0d0d] text-white border-t border-[#1f1f23]">
            <div className="section-container">
                {/* Section Header */}
                <div className="section-header-row">
                    <div>
                        <div className="section-eyebrow-row">
                            <span className="section-diamond" />
                            <span className="section-eyebrow">
                                {locales.members.sectionSubtitle}
                            </span>
                        </div>
                        <h2 className="section-title">
                            {locales.members.previewTitle}
                        </h2>
                    </div>
                    <Link
                        href="/members"
                        className="section-link"
                    >
                        {locales.members.previewCta}
                    </Link>
                </div>

                {/* 3 Eboard Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {eboardList.map((member) => (
                        <div
                            key={member.id}
                            className="chamfer-card-outer group hover:z-20 h-full"
                        >
                            <Link
                                href={`/members#select#${member.id}`}
                                className="chamfer-card-inner bg-[#161619] flex flex-col justify-between overflow-hidden cursor-pointer h-full"
                            >
                                <div className="card-content-body">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {member.subsystems.map((sub) => (
                                                <span
                                                    key={sub}
                                                    className="subsystem-tag"
                                                >
                                                    {sub}
                                                </span>
                                            ))}
                                        </div>
                                        {member.gradYear != null && (
                                            <span className="text-xs text-gray-400 flex-shrink-0">
                                                Class of {member.gradYear}
                                            </span>
                                        )}
                                    </div>

                                    {/* Main Row: Big Square Image on left, Name/Major/Contributions on right */}
                                    <div className="flex items-start gap-4">
                                        {member.image && (
                                            <div className="chamfer-thumb-outer w-20 h-20 sm:w-24 sm:h-24 flex-shrink-0">
                                                <div className="chamfer-thumb-inner bg-[#222226]">
                                                    <Image
                                                        src={member.image}
                                                        alt={member.name}
                                                        fill
                                                        sizes="(max-width: 640px) 80px, 96px"
                                                        className="object-cover object-center"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                        <div className="flex flex-col flex-1 min-w-0">
                                            <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-[#f87171] transition-colors leading-tight">
                                                {member.name}
                                            </h3>
                                            <div className="text-xs text-[#f87171] font-semibold mt-0.5">
                                                {member.role}
                                            </div>
                                            {member.major && (
                                                <p className="text-xs font-semibold text-gray-400 mt-1">
                                                    {member.major}
                                                </p>
                                            )}
                                            {member.contributions && (
                                                <p className="text-xs text-gray-400 leading-relaxed mt-2 line-clamp-3">
                                                    {member.contributions}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Bottom Card Prompt with darker background and clear divide matching ProjectShowcase */}
                                <div className="card-prompt-bar">
                                    <span>{locales.members.cardCta}</span>
                                    <span>→</span>
                                </div>
                            </Link>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
