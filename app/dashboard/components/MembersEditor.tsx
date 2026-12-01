"use client";

import { useState } from "react";
import type { Member, SubsystemRole, MemberStatus } from "@/app/data/members";
import { SUBSYSTEM_ROLES } from "@/app/data/members";
import { MemberCard } from "@/app/components/cards";
import CatalogEditorShell from "./CatalogEditorShell";
import ImageUploader, { getUploadPreview, PendingUpload } from "./ImageUploader";

interface MembersEditorProps {
    members: Member[];
    pendingUploads: PendingUpload[];
    onChange: (updated: Member[], pendingUpload?: PendingUpload) => void;
}

export default function MembersEditor({ members, pendingUploads, onChange }: MembersEditorProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedIdx, setSelectedIdx] = useState(0);
    const [filterStatus, setFilterStatus] = useState<"all" | MemberStatus>("all");

    const safeIdx = members.length > 0 ? Math.min(selectedIdx, members.length - 1) : -1;
    const currentMember = safeIdx >= 0 ? members[safeIdx] : undefined;
    const getMemberImage = (m: Member) =>
        getUploadPreview(pendingUploads, m.image) || m.image || "/branding/RR_Icon.png";

    const filteredMembers = members.filter((m) => {
        const q = searchTerm.toLowerCase();
        const matchesSearch = m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q);
        return matchesSearch && (filterStatus === "all" || m.status === filterStatus);
    });

    const idError =
        currentMember &&
        (!currentMember.id.trim()
            ? "ID Slug cannot be empty."
            : members.some((m, idx) => idx !== safeIdx && m.id === currentMember.id)
              ? "Another member already uses this ID Slug."
              : null);

    const handleUpdateField = <K extends keyof Member>(field: K, value: Member[K]) => {
        if (!currentMember) return;
        onChange(members.map((m, idx) => (idx === safeIdx ? { ...m, [field]: value } : m)));
    };

    const handleSubsystemToggle = (sub: SubsystemRole) => {
        if (!currentMember) return;
        const exists = currentMember.subsystems.includes(sub);
        handleUpdateField(
            "subsystems",
            exists ? currentMember.subsystems.filter((s) => s !== sub) : [...currentMember.subsystems, sub]
        );
    };

    const handleAddNewMember = () => {
        const newMember: Member = {
            id: `member-${crypto.randomUUID().slice(0, 8)}`,
            name: "New Member",
            role: "Controls Member",
            subsystems: ["Controls"],
            status: "active",
            gradYear: 2028,
            major: "Computer Engineering",
            image: "/branding/RR_Icon.png",
            contributions: "",
        };
        onChange([newMember, ...members]);
        setSelectedIdx(0);
    };

    const handleDeleteMember = () => {
        if (!currentMember || !confirm("Are you sure you want to delete this member?")) return;
        const updatedList = members.filter((_, idx) => idx !== safeIdx);
        onChange(updatedList);
        setSelectedIdx(Math.max(0, safeIdx - 1));
    };

    const renderTextField = (
        field: "name" | "role" | "major" | "linkedin" | "github",
        label: string,
        type: "text" | "url" = "text",
        placeholder?: string
    ) => (
        <div className="col-span-2 sm:col-span-1">
            <label className="dash-label">{label}</label>
            <input
                type={type}
                value={currentMember?.[field] || ""}
                onChange={(e) => handleUpdateField(field, e.target.value)}
                placeholder={placeholder}
                className="dash-input"
            />
        </div>
    );

    return (
        <CatalogEditorShell
            listTitle={`Team Directory (${members.length})`}
            addLabel="+ Add Member"
            onAdd={handleAddNewMember}
            filterSlot={
                <div className="flex flex-col gap-2">
                    <input
                        type="text"
                        placeholder="Search by name or role..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="dash-input"
                    />
                    <div className="flex gap-1">
                        {(["all", "active", "alumni"] as const).map((status) => (
                            <button
                                key={status}
                                onClick={() => setFilterStatus(status)}
                                className={`dash-tab flex-1 py-1 text-[10px] ${
                                    filterStatus === status ? "dash-tab-active" : "dash-tab-inactive"
                                }`}
                            >
                                {status}
                            </button>
                        ))}
                    </div>
                </div>
            }
            items={filteredMembers}
            getItemMeta={(m, idx) => ({
                key: `${idx}-${m.id}`,
                title: m.name,
                subtitle: m.role,
                imageSrc: getMemberImage(m),
                imageClassName: "object-cover",
                imageFrameClassName: "relative w-8 h-8 rounded-full overflow-hidden bg-[#2a2a2a] flex-shrink-0",
                trailing: (
                    <span
                        className={`text-[9px] font-mono uppercase px-1.5 py-0.5 border flex-shrink-0 ${
                            m.status === "active"
                                ? "bg-emerald-950/60 text-emerald-400 border-emerald-800/40"
                                : "bg-[#202022] text-gray-400 border-[#333333]"
                        }`}
                    >
                        {m.status}
                    </span>
                ),
            })}
            isSelected={(m) => m === currentMember}
            onSelect={(m) => setSelectedIdx(members.indexOf(m))}
            editorEyebrow="Editing Member"
            editorTitle={currentMember?.name}
            onDelete={handleDeleteMember}
            editorBody={
                currentMember && (
                    <div className="grid grid-cols-2 gap-4">
                        {renderTextField("name", "Full Name")}

                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">ID Slug</label>
                            <input
                                type="text"
                                value={currentMember.id}
                                onChange={(e) => handleUpdateField("id", e.target.value)}
                                className={`dash-input font-mono ${idError ? "!border-red-500" : ""}`}
                            />
                            {idError && <p className="text-[10px] text-red-400 mt-1">{idError}</p>}
                        </div>

                        {renderTextField("role", "Team Role / Title")}

                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">Status</label>
                            <div className="flex gap-1.5">
                                {(["active", "alumni"] as const).map((status) => (
                                    <button
                                        key={status}
                                        type="button"
                                        onClick={() => handleUpdateField("status", status)}
                                        className={`flex-1 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                                            currentMember.status === status
                                                ? "bg-[#c5050c] border-[#c5050c] text-white shadow-sm"
                                                : "bg-[#1c1c1f] border-[#333333] text-gray-400 hover:text-white"
                                        }`}
                                    >
                                        {status}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="col-span-2">
                            <label className="dash-label">Subsystems (Assigned Teams)</label>
                            <div className="flex gap-2 flex-wrap">
                                {SUBSYSTEM_ROLES.filter((s): s is SubsystemRole => s !== "All").map((sub) => (
                                    <button
                                        key={sub}
                                        type="button"
                                        onClick={() => handleSubsystemToggle(sub)}
                                        className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider border cursor-pointer ${
                                            currentMember.subsystems.includes(sub)
                                                ? "bg-[#c5050c] border-[#c5050c] text-white"
                                                : "bg-[#1c1c1f] border-[#333333] text-gray-400 hover:text-white"
                                        }`}
                                    >
                                        {sub}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {renderTextField("major", "Major", "text", "e.g. Mechanical Engineering")}

                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">Graduation Year</label>
                            <input
                                type="number"
                                value={currentMember.gradYear ?? ""}
                                onChange={(e) => {
                                    const raw = e.target.value;
                                    handleUpdateField("gradYear", raw === "" ? undefined : Number(raw));
                                }}
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="dash-label">Contributions</label>
                            <textarea
                                rows={2}
                                value={currentMember.contributions || ""}
                                onChange={(e) => handleUpdateField("contributions", e.target.value)}
                                placeholder="Write a sentence about what this member has contributed..."
                                className="dash-textarea"
                            />
                        </div>

                        {renderTextField("linkedin", "LinkedIn URL", "url", "https://linkedin.com/in/...")}
                        {renderTextField("github", "GitHub URL", "url", "https://github.com/...")}

                        <div className="col-span-2">
                            <ImageUploader
                                key={`member-img-${safeIdx}`}
                                currentPath={currentMember.image}
                                previewOverride={getUploadPreview(pendingUploads, currentMember.image)}
                                targetDirectory="assets/members"
                                itemIdentifier={currentMember.id || `member-${safeIdx}`}
                                onImageSelected={(path, upload) => {
                                    const updatedList = members.map((m, idx) =>
                                        idx === safeIdx ? { ...m, image: path } : m
                                    );
                                    onChange(updatedList, upload);
                                }}
                            />
                        </div>
                    </div>
                )
            }
            preview={
                currentMember && (
                    <MemberCard
                        member={currentMember}
                        imageSrc={getMemberImage(currentMember)}
                        showLinks
                        thumbSizeClass="w-20 h-20"
                    />
                )
            }
        />
    );
}
