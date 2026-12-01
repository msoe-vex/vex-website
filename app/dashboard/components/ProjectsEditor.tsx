"use client";

import { useState } from "react";
import type { Project } from "@/app/data/projects";
import { ProjectCard } from "@/app/components/cards";
import CatalogEditorShell from "./CatalogEditorShell";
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
    const [selectedIdx, setSelectedIdx] = useState(0);

    const safeIdx = projects.length > 0 ? Math.min(selectedIdx, projects.length - 1) : -1;
    const currentProject = safeIdx >= 0 ? projects[safeIdx] : undefined;
    const getProjectImage = (p: Project) =>
        getUploadPreview(pendingUploads, p.image) || p.image || "/branding/RR_Logo.png";

    const handleUpdateField = <K extends keyof Project>(field: K, value: Project[K]) => {
        if (!currentProject) return;
        onChange(projects.map((p, idx) => (idx === safeIdx ? { ...p, [field]: value } : p)));
    };

    const handleAddNewProject = () => {
        const newProject: Project = {
            id: `project-${crypto.randomUUID().slice(0, 8)}`,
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
        setSelectedIdx(0);
    };

    const handleDeleteProject = () => {
        if (!currentProject || !confirm("Are you sure you want to delete this project?")) return;
        onChange(projects.filter((_, idx) => idx !== safeIdx));
        setSelectedIdx(Math.max(0, safeIdx - 1));
    };

    return (
        <CatalogEditorShell
            listTitle={`Robots & Projects (${projects.length})`}
            addLabel="+ Add Project"
            onAdd={handleAddNewProject}
            items={projects}
            getItemMeta={(p, idx) => ({
                key: `${idx}-${p.id}`,
                title: p.title,
                subtitle: p.season,
                imageSrc: getProjectImage(p),
                trailing: <span className="text-[10px] font-mono text-gray-500">#{p.orderIndex}</span>,
            })}
            isSelected={(_, idx) => idx === safeIdx}
            onSelect={(_, idx) => setSelectedIdx(idx)}
            editorEyebrow="Editing Robot / Project"
            editorTitle={currentProject?.title}
            onDelete={handleDeleteProject}
            editorBody={
                currentProject && (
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
                                key={`project-img-${safeIdx}`}
                                currentPath={currentProject.image}
                                previewOverride={getUploadPreview(pendingUploads, currentProject.image)}
                                targetDirectory="assets/projects"
                                itemIdentifier={currentProject.id}
                                onImageSelected={(path, upload) => {
                                    const updatedList = projects.map((p, idx) =>
                                        idx === safeIdx ? { ...p, image: path } : p
                                    );
                                    onChange(updatedList, upload);
                                }}
                            />
                        </div>
                    </div>
                )
            }
            preview={
                currentProject && (
                    <ProjectCard
                        project={currentProject}
                        imageSrc={getProjectImage(currentProject)}
                        maxHighlights={2}
                        showPriority
                    />
                )
            }
        />
    );
}
