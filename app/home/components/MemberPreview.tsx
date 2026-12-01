"use client";

import { useSyncExternalStore } from "react";
import members, { Member } from "@/app/data/members";
import locales from "@/app/data/locales";
import Link from "next/link";
import { MemberCard } from "@/app/components/cards";

function getActiveEboard(): Member[] {
    return members.filter((m) => m.subsystems.includes("Eboard") && m.status === "active");
}

const initialEboard = getActiveEboard().slice(0, 3);
let clientShuffledEboard: Member[] | null = null;

const subscribe = () => () => {};
const getServerSnapshot = () => initialEboard;

function getClientSnapshot(): Member[] {
    if (!clientShuffledEboard) {
        clientShuffledEboard = [...getActiveEboard()].sort(() => 0.5 - Math.random()).slice(0, 3);
    }
    return clientShuffledEboard;
}

export default function MemberPreview() {
    const eboardList = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
    if (eboardList.length === 0) return null;

    return (
        <section id="members-preview" className="py-8 px-4 bg-[#0d0d0d] text-white border-t border-[#1f1f23]">
            <div className="section-container">
                <div className="section-header-row">
                    <div>
                        <div className="section-eyebrow-row">
                            <span className="section-diamond" />
                            <span className="section-eyebrow">{locales.members.sectionSubtitle}</span>
                        </div>
                        <h2 className="section-title">{locales.members.previewTitle}</h2>
                    </div>
                    <Link href="/members" className="section-link">
                        {locales.members.previewCta}
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {eboardList.map((member) => (
                        <MemberCard
                            key={member.id}
                            member={member}
                            href={`/members#select#${member.id}`}
                            ctaText={locales.members.cardCta}
                            thumbSizeClass="w-20 h-20 sm:w-24 sm:h-24"
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}
