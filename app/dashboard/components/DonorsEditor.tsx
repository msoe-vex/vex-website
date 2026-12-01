"use client";

import { useState } from "react";
import type { Donor } from "@/app/data/donors";
import { getAssetWebPath } from "@/app/util/assetPolicy";
import CatalogEditorShell from "./CatalogEditorShell";
import ImageUploader, { getUploadPreview, PendingUpload } from "./ImageUploader";

interface DonorsEditorProps {
    donors: Donor[];
    pendingUploads: PendingUpload[];
    onChange: (updated: Donor[], pendingUpload?: PendingUpload) => void;
}

function normalizeDonorPath(img: string): string {
    if (!img) return "/branding/RR_Logo.png";
    if (img.startsWith("/") || img.startsWith("http")) return img;
    return getAssetWebPath("assets/donors", img);
}

export default function DonorsEditor({ donors, pendingUploads, onChange }: DonorsEditorProps) {
    const [selectedIdx, setSelectedIdx] = useState(0);

    const safeIdx = donors.length > 0 ? Math.min(selectedIdx, donors.length - 1) : -1;
    const currentDonor = safeIdx >= 0 ? donors[safeIdx] : undefined;

    const getDonorImage = (d: Donor) => {
        const webPath = normalizeDonorPath(d.img);
        return getUploadPreview(pendingUploads, webPath) || webPath;
    };

    const handleUpdate = <K extends keyof Donor>(field: K, val: Donor[K]) => {
        if (!currentDonor) return;
        onChange(donors.map((d, idx) => (idx === safeIdx ? { ...d, [field]: val } : d)));
    };

    const handleAdd = () => {
        const next = [...donors, { alt: "New Donor", img: "/branding/RR_Logo.png", link: "https://" }];
        onChange(next);
        setSelectedIdx(next.length - 1);
    };

    const handleDelete = () => {
        if (!currentDonor || !confirm("Remove this donor?")) return;
        onChange(donors.filter((_, i) => i !== safeIdx));
        setSelectedIdx(Math.max(0, safeIdx - 1));
    };

    return (
        <CatalogEditorShell
            listTitle={`Donors (${donors.length})`}
            addLabel="+ Add Donor"
            onAdd={handleAdd}
            items={donors}
            getItemMeta={(d, idx) => ({
                key: String(idx),
                title: d.alt,
                subtitle: d.link,
                imageSrc: getDonorImage(d),
                imageClassName: "object-contain p-0.5",
                imageFrameClassName: "relative w-10 h-10 bg-white/5 border border-[#333] p-1 flex-shrink-0 overflow-hidden",
            })}
            isSelected={(_, idx) => idx === safeIdx}
            onSelect={(_, idx) => setSelectedIdx(idx)}
            editorEyebrow="Editing Donor"
            editorTitle={currentDonor?.alt}
            onDelete={handleDelete}
            editorBody={
                currentDonor && (
                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">Donor / Organization Name</label>
                            <input
                                type="text"
                                value={currentDonor.alt}
                                onChange={(e) => handleUpdate("alt", e.target.value)}
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">Donor Website URL</label>
                            <input
                                type="url"
                                value={currentDonor.link}
                                onChange={(e) => handleUpdate("link", e.target.value)}
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="dash-label">Logo Filename or Path</label>
                            <input
                                type="text"
                                value={currentDonor.img}
                                onChange={(e) => handleUpdate("img", e.target.value)}
                                placeholder="e.g. Milwaukee_Tool.png"
                                className="dash-input font-mono"
                            />
                        </div>

                        <div className="col-span-2">
                            <ImageUploader
                                key={`donor-img-${safeIdx}`}
                                currentPath={normalizeDonorPath(currentDonor.img)}
                                previewOverride={getUploadPreview(pendingUploads, normalizeDonorPath(currentDonor.img))}
                                targetDirectory="assets/donors"
                                itemIdentifier={currentDonor.alt.toLowerCase().replace(/\s+/g, "-")}
                                onImageSelected={(path, upload) => {
                                    const bare = path.replace(/^\/assets\/donors\//, "").replace(/^\/donors\//, "");
                                    const next = donors.map((d, idx) =>
                                        idx === safeIdx ? { ...d, img: bare } : d
                                    );
                                    onChange(next, upload);
                                }}
                            />
                        </div>
                    </div>
                )
            }
        />
    );
}
