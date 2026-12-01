"use client";

import { useState } from "react";
import Image from "next/image";
import type { Project } from "@/app/data/projects";
import { ProjectCard } from "@/app/components/cards";
import ImageUploader, { getUploadPreview, PendingUpload } from "./ImageUploader";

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
                        <span key={`${label}-${i}`} className="badge-award flex items-center gap-1.5">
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
    const getProjectImage = (p: Project) =>
        getUploadPreview(pendingUploads, p.image) || p.image || "/branding/RR_Logo.png";

    const handleUpdateField = <K extends keyof Project>(field: K, value: Project[K]) => {
        if (!currentProject) return;
        onChange(projects.map((p) => (p.id === currentProject.id ? { ...p, [field]: value } : p)));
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
        onChange([newProject, ...projects]);
        setSelectedProjectId(newId);
    };

    const handleDeleteProject = (id: string) => {
        if (!confirm("Are you sure you want to delete this project?")) return;
        const updatedList = projects.filter((p) => p.id !== id);
        onChange(updatedList);
        if (selectedProjectId === id) setSelectedProjectId(updatedList[0]?.id || "");
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Project Catalog List */}
            <div className="lg:col-span-4 dash-sidebar-card flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <h2 className="dash-section-title">Robots &amp; Projects ({projects.length})</h2>
                    <button onClick={handleAddNewProject} className="btn-add">+ Add Project</button>
                </div>

                <div className="dash-list-container">
                    {projects.map((p) => {
                        const imgSrc = getProjectImage(p);
                        return (
                            <div
                                key={p.id}
                                onClick={() => setSelectedProjectId(p.id)}
                                className={`dash-list-item ${
                                    p.id === currentProject?.id ? "dash-list-item-active" : "dash-list-item-inactive"
                                }`}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="relative w-10 h-10 bg-[#252525] border border-[#333] flex-shrink-0">
                                        <Image
                                            src={imgSrc}
                                            alt={p.title}
                                            fill
                                            sizes="40px"
                                            className="object-contain"
                                            unoptimized={imgSrc.startsWith("data:") || imgSrc.startsWith("blob:")}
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
                            <span className="dash-eyebrow">Editing Robot / Project</span>
                            <h3 className="text-lg font-bold text-white">{currentProject.title}</h3>
                        </div>
                        <button onClick={() => handleDeleteProject(currentProject.id)} className="dash-delete-btn">
                            Delete
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="dash-label">Title</label>
                            <input
                                type="text"
                                value={currentProject.title}
                                onChange={(e) => handleUpdateField("title", e.target.value)}
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">Season Tag</label>
                            <input
                                type="text"
                                value={currentProject.season}
                                onChange={(e) => handleUpdateField("season", e.target.value)}
                                placeholder="e.g. 2024-2025"
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                            <label className="dash-label">Display Order Index</label>
                            <input
                                type="number"
                                value={currentProject.orderIndex}
                                onChange={(e) => handleUpdateField("orderIndex", Number(e.target.value))}
                                className="dash-input"
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="dash-label">Description</label>
                            <textarea
                                rows={3}
                                value={currentProject.description}
                                onChange={(e) => handleUpdateField("description", e.target.value)}
                                className="dash-textarea"
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="dash-label">GitHub URL</label>
                            <input
                                type="url"
                                value={currentProject.githubUrl || ""}
                                onChange={(e) => handleUpdateField("githubUrl", e.target.value)}
                                className="dash-input"
                            />
                        </div>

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

                        <TagListInput
                            label="Awards Won"
                            items={currentProject.awards || []}
                            placeholder="e.g. Design Award Finalist..."
                            variant="badges"
                            onAdd={(item) => handleUpdateField("awards", [...(currentProject.awards || []), item])}
                            onRemove={(idx) =>
                                handleUpdateField(
                                    "awards",
                                    (currentProject.awards || []).filter((_, i) => i !== idx)
                                )
                            }
                        />

                        <div className="col-span-2">
                            <ImageUploader
                                key={`project-img-${currentProject.id}`}
                                currentPath={currentProject.image}
                                previewOverride={getUploadPreview(pendingUploads, currentProject.image)}
                                targetDirectory="assets/projects"
                                itemIdentifier={currentProject.id}
                                onImageSelected={(path, upload) => {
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
                    <span className="dash-preview-label">Live Card Preview</span>
                    <div>
                        <ProjectCard
                            project={currentProject}
                            imageSrc={getProjectImage(currentProject)}
                            maxHighlights={2}
                            showPriority
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
