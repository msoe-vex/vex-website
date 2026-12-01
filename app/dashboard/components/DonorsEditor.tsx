"use client";

import { useState } from "react";
import Image from "next/image";
import type { Donor } from "@/app/data/donors";
import ImageUploader, { PendingUpload } from "./ImageUploader";
import { getAssetWebPath } from "@/app/util/assetPolicy";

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
    const [selectedIdx, setSelectedIdx] = useState<number>(0);

    const currentDonor = donors[selectedIdx] || donors[0];

    const getUploadPreview = (webPath: string) => {
        return pendingUploads.find((u) => u.targetPath === `public${webPath}`)?.previewUrl;
    };

    const getDonorImage = (d: Donor) => {
        const webPath = normalizeDonorPath(d.img);
        return getUploadPreview(webPath) || webPath;
    };

    const handleUpdate = <K extends keyof Donor>(field: K, val: Donor[K]) => {
        if (!currentDonor) return;
        const next = donors.map((d, idx) => (idx === selectedIdx ? { ...d, [field]: val } : d));
        onChange(next);
    };

    const handleAdd = () => {
        const newDonor: Donor = {
            alt: "New Donor",
            img: "/branding/RR_Logo.png",
            link: "https://",
        };
        const next = [...donors, newDonor];
        onChange(next);
        setSelectedIdx(next.length - 1);
    };

    const handleDelete = (index: number) => {
        if (confirm("Remove this donor?")) {
            const next = donors.filter((_, i) => i !== index);
            onChange(next);
            setSelectedIdx(Math.max(0, index - 1));
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* List */}
            <div className="lg:col-span-4 dash-sidebar-card flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <h2 className="dash-section-title">
                        Donors ({donors.length})
                    </h2>
                    <button
                        onClick={handleAdd}
                        className="btn-add"
                    >
                        + Add Donor
                    </button>
                </div>

                <div className="dash-list-container">
                    {donors.map((d, idx) => {
                        const isSelected = idx === selectedIdx;
                        const donorImg = getDonorImage(d);
                        return (
                            <div
                                key={idx}
                                onClick={() => setSelectedIdx(idx)}
                                className={`dash-list-item ${
                                    isSelected
                                        ? "dash-list-item-active"
                                        : "dash-list-item-inactive"
                                }`}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="relative w-10 h-10 bg-white/5 border border-[#333] p-1 flex-shrink-0 overflow-hidden">
                                        <Image
                                            src={donorImg}
                                            alt={d.alt}
                                            fill
                                            sizes="40px"
                                            className="object-contain p-0.5"
                                            unoptimized={
                                                donorImg.startsWith("data:") ||
                                                donorImg.startsWith("blob:")
                                            }
                                            onError={(e) => {
                                                // fallback
                                                (e.target as HTMLImageElement).src = "/branding/RR_Logo.png";
                                            }}
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold truncate leading-tight">{d.alt}</p>
                                        <p className="text-[10px] text-gray-400 truncate">{d.link}</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Form */}
            {currentDonor && (
                <div className="lg:col-span-8 dash-editor-card flex flex-col gap-4">
                    <div className="dash-editor-header">
                        <div>
                            <span className="dash-eyebrow">
                                Editing Donor
                            </span>
                            <h3 className="text-lg font-bold text-white">{currentDonor.alt}</h3>
                        </div>
                        <button
                            onClick={() => handleDelete(selectedIdx)}
                            className="dash-delete-btn"
                        >
                            Delete
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">
                                Donor / Organization Name
                            </label>
                            <input
                                type="text"
                                value={currentDonor.alt}
                                onChange={(e) => handleUpdate("alt", e.target.value)}
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">
                                Donor Website URL
                            </label>
                            <input
                                type="url"
                                value={currentDonor.link}
                                onChange={(e) => handleUpdate("link", e.target.value)}
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="dash-label">
                                Logo Filename or Path
                            </label>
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
                                key={`donor-img-${selectedIdx}`}
                                currentPath={normalizeDonorPath(currentDonor.img)}
                                previewOverride={getUploadPreview(normalizeDonorPath(currentDonor.img))}
                                targetDirectory="assets/donors"
                                itemIdentifier={currentDonor.alt.toLowerCase().replace(/\s+/g, "-")}
                                onImageSelected={(path, upload) => {
                                    const bare = path.replace(/^\/assets\/donors\//, "").replace(/^\/donors\//, "");
                                    const next = donors.map((d, idx) =>
                                        idx === selectedIdx ? { ...d, img: bare } : d
                                    );
                                    onChange(next, upload);
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
