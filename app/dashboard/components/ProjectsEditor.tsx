"use client";

import { useState } from "react";
import Image from "next/image";
import type { Project } from "@/app/data/projects";
import ImageUploader, { PendingUpload } from "./ImageUploader";

interface ProjectsEditorProps {
    projects: Project[];
    pendingUploads: PendingUpload[];
    onChange: (updated: Project[], pendingUpload?: PendingUpload) => void;
}

interface TagListInputProps {
    label: string;
    items: string[];
    placeholder: string;
    variant: "list" | "badges";
    onAdd: (item: string) => void;
    onRemove: (index: number) => void;
}

function TagListInput({ label, items, placeholder, variant, onAdd, onRemove }: TagListInputProps) {
    const [draft, setDraft] = useState("");

    const submit = () => {
        const trimmed = draft.trim();
        if (!trimmed) return;
        onAdd(trimmed);
        setDraft("");
    };

    return (
        <div className="col-span-2">
            <label className="dash-label">{label}</label>
            <div className="flex gap-2 mb-2">
                <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={placeholder}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), submit())}
                    className="dash-input flex-1"
                />
                <button
                    type="button"
                    onClick={submit}
                    className="px-3 py-1.5 bg-[#252528] hover:bg-[#333] text-white text-xs font-bold"
                >
                    + Add
                </button>
            </div>
            {variant === "list" ? (
                <div className="flex flex-col gap-1">
                    {items.map((item, i) => (
                        <div
                            key={`${label}-${i}`}
                            className="flex items-center justify-between bg-[#19191c] px-3 py-1 text-xs text-gray-300 border border-[#26262a]"
                        >
                            <span>• {item}</span>
                            <button
                                type="button"
                                onClick={() => onRemove(i)}
                                className="text-red-400 hover:text-red-300 text-xs font-bold ml-2 cursor-pointer"
                            >
                                ×
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="flex flex-wrap gap-1.5">
                    {items.map((item, i) => (
                        <span
                            key={`${label}-${i}`}
                            className="badge-award flex items-center gap-1.5"
                        >
                            <span>{item}</span>
                            <button
                                type="button"
                                onClick={() => onRemove(i)}
                                className="text-gray-400 hover:text-red-400 cursor-pointer"
                            >
                                ×
                            </button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function ProjectsEditor({ projects, pendingUploads, onChange }: ProjectsEditorProps) {
    const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || "");

    const currentProject = projects.find((p) => p.id === selectedProjectId) || projects[0];

    const getUploadPreview = (webPath?: string) => {
        if (!webPath) return undefined;
        return pendingUploads.find((u) => u.targetPath === `public${webPath}`)?.previewUrl;
    };

    const getProjectImage = (p: Project) => {
        return getUploadPreview(p.image) || p.image || "/branding/RR_Logo.png";
    };

    const handleUpdateField = <K extends keyof Project>(field: K, value: Project[K]) => {
        if (!currentProject) return;
        const updatedList = projects.map((p) => (p.id === currentProject.id ? { ...p, [field]: value } : p));
        onChange(updatedList);
    };

    const handleAddNewProject = () => {
        const newId = `project-${crypto.randomUUID().slice(0, 8)}`;
        const newProject: Project = {
            id: newId,
            title: "New Robot Platform",
            season: "2025-2026",
            orderIndex: 1,
            description: "High-performance collegiate robot platform built for competitive match play.",
            image: "/branding/RR_Logo.png",
            githubUrl: "https://github.com/msoe-vex",
            highlights: ["Custom 6-motor drivetrain"],
            awards: [],
        };
        const updatedList = [newProject, ...projects];
        onChange(updatedList);
        setSelectedProjectId(newId);
    };

    const handleDeleteProject = (id: string) => {
        if (confirm(`Are you sure you want to delete this project?`)) {
            const updatedList = projects.filter((p) => p.id !== id);
            onChange(updatedList);
            if (selectedProjectId === id) {
                setSelectedProjectId(updatedList[0]?.id || "");
            }
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Project Catalog List */}
            <div className="lg:col-span-4 dash-sidebar-card flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <h2 className="dash-section-title">
                        Robots &amp; Projects ({projects.length})
                    </h2>
                    <button
                        onClick={handleAddNewProject}
                        className="btn-add"
                    >
                        + Add Project
                    </button>
                </div>

                <div className="dash-list-container">
                    {projects.map((p) => {
                        const isSelected = p.id === currentProject?.id;
                        return (
                            <div
                                key={p.id}
                                onClick={() => setSelectedProjectId(p.id)}
                                className={`dash-list-item ${
                                    isSelected
                                        ? "dash-list-item-active"
                                        : "dash-list-item-inactive"
                                }`}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="relative w-10 h-10 bg-[#252525] border border-[#333] flex-shrink-0">
                                        <Image
                                            src={getProjectImage(p)}
                                            alt={p.title}
                                            fill
                                            sizes="40px"
                                            className="object-contain"
                                            unoptimized={
                                                getProjectImage(p).startsWith("data:") ||
                                                getProjectImage(p).startsWith("blob:")
                                            }
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold truncate leading-tight">{p.title}</p>
                                        <p className="text-[10px] text-gray-400 font-mono">{p.season}</p>
                                    </div>
                                </div>
                                <span className="text-[10px] font-mono text-gray-500">#{p.orderIndex}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Middle: Edit Form */}
            {currentProject && (
                <div className="lg:col-span-5 dash-editor-card flex flex-col gap-4">
                    <div className="dash-editor-header">
                        <div>
                            <span className="dash-eyebrow">
                                Editing Robot / Project
                            </span>
                            <h3 className="text-lg font-bold text-white">{currentProject.title}</h3>
                        </div>
                        <button
                            onClick={() => handleDeleteProject(currentProject.id)}
                            className="dash-delete-btn"
                        >
                            Delete
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="dash-label">
                                Title
                            </label>
                            <input
                                type="text"
                                value={currentProject.title}
                                onChange={(e) => handleUpdateField("title", e.target.value)}
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">
                                Season Tag
                            </label>
                            <input
                                type="text"
                                value={currentProject.season}
                                onChange={(e) => handleUpdateField("season", e.target.value)}
                                placeholder="e.g. 2024-2025"
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">
                                Display Order Index
                            </label>
                            <input
                                type="number"
                                value={currentProject.orderIndex}
                                onChange={(e) => handleUpdateField("orderIndex", Number(e.target.value))}
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="dash-label">
                                Description
                            </label>
                            <textarea
                                rows={3}
                                value={currentProject.description}
                                onChange={(e) => handleUpdateField("description", e.target.value)}
                                className="dash-textarea"
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="dash-label">
                                GitHub URL
                            </label>
                            <input
                                type="url"
                                value={currentProject.githubUrl || ""}
                                onChange={(e) => handleUpdateField("githubUrl", e.target.value)}
                                className="dash-input"
                            />
                        </div>

                        {/* Technical Highlights */}
                        <TagListInput
                            label="Technical Highlights"
                            items={currentProject.highlights || []}
                            placeholder="Add engineering highlight..."
                            variant="list"
                            onAdd={(item) =>
                                handleUpdateField("highlights", [...(currentProject.highlights || []), item])
                            }
                            onRemove={(idx) =>
                                handleUpdateField(
                                    "highlights",
                                    (currentProject.highlights || []).filter((_, i) => i !== idx)
                                )
                            }
                        />

                        {/* Awards */}
                        <TagListInput
                            label="Awards Won"
                            items={currentProject.awards || []}
                            placeholder="e.g. Design Award Finalist..."
                            variant="badges"
                            onAdd={(item) =>
                                handleUpdateField("awards", [...(currentProject.awards || []), item])
                            }
                            onRemove={(idx) =>
                                handleUpdateField(
                                    "awards",
                                    (currentProject.awards || []).filter((_, i) => i !== idx)
                                )
                            }
                        />

                        {/* Image Uploader */}
                        <div className="col-span-2">
                            <ImageUploader
                                key={`project-img-${currentProject.id}`}
                                currentPath={currentProject.image}
                                previewOverride={getUploadPreview(currentProject.image)}
                                targetDirectory="assets/projects"
                                itemIdentifier={currentProject.id}
                                onImageSelected={(path, upload) => {
                                    if (!currentProject) return;
                                    const updatedList = projects.map((p) =>
                                        p.id === currentProject.id ? { ...p, image: path } : p
                                    );
                                    onChange(updatedList, upload);
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Right: Live Preview Card */}
            {currentProject && (
                <div className="lg:col-span-3 flex flex-col gap-3">
                    <span className="dash-preview-label">
                        Live Card Preview
                    </span>

                    <div className="chamfer-card-outer">
                        <div className="chamfer-card-inner bg-[#161616] p-5 flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <span className="subsystem-tag">
                                    {currentProject.season}
                                </span>
                                <span className="text-[10px] font-mono text-gray-400">
                                    Priority #{currentProject.orderIndex}
                                </span>
                            </div>

                            <div className="relative w-full h-36 bg-[#202022] border border-[#333333] flex items-center justify-center overflow-hidden">
                                <Image
                                    src={getProjectImage(currentProject)}
                                    alt={currentProject.title}
                                    fill
                                    sizes="250px"
                                    className="object-contain"
                                    unoptimized={
                                        getProjectImage(currentProject).startsWith("data:") ||
                                        getProjectImage(currentProject).startsWith("blob:")
                                    }
                                />
                            </div>

                            <h4 className="text-base font-bold text-white leading-tight">
                                {currentProject.title}
                            </h4>
                            <p className="text-xs text-gray-400 line-clamp-3">
                                {currentProject.description}
                            </p>

                            {currentProject.highlights && currentProject.highlights.length > 0 && (
                                <div className="text-[11px] text-gray-300 space-y-0.5 pt-2 border-t border-[#26262a]">
                                    <span className="text-[10px] font-bold uppercase text-[#c5050c] block">
                                        Highlights:
                                    </span>
                                    {currentProject.highlights.slice(0, 2).map((h, i) => (
                                        <div key={`prev-highlight-${i}`} className="truncate">• {h}</div>
                                    ))}
                                </div>
                            )}

                            {currentProject.awards && currentProject.awards.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-2">
                                    {currentProject.awards.map((a, i) => (
                                        <span
                                            key={`prev-award-${i}`}
                                            className="badge-award"
                                        >
                                            {a}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

