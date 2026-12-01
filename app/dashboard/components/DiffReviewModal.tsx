"use client";

import { useState } from "react";
import type { PendingUpload } from "./ImageUploader";
import { createBranch, deleteBranch, commitFile, deleteFile, createPullRequest, PullRequestResult } from "../services/githubApi";

export interface PendingFileChange {
    filePath: string;
    description: string;
    generatedContent: string;
}

interface DiffReviewModalProps {
    onClose: () => void;
    token: string;
    pendingChanges: PendingFileChange[];
    pendingUploads: PendingUpload[];
    pendingDeletes?: string[];
    onPrCreatedSuccess: () => void;
}

export default function DiffReviewModal({
    onClose,
    token,
    pendingChanges,
    pendingUploads,
    pendingDeletes = [],
    onPrCreatedSuccess,
}: DiffReviewModalProps) {
    const [prTitle, setPrTitle] = useState(
        `Update website data via Dashboard (${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })} ${new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })})`
    );
    const [prDescription, setPrDescription] = useState("Automated content update submitted via Raider Robotics Web Dashboard.");
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [createdPr, setCreatedPr] = useState<PullRequestResult | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const canSubmit =
        !isSubmitting &&
        prTitle.trim().length > 0 &&
        (pendingChanges.length > 0 || pendingUploads.length > 0 || pendingDeletes.length > 0);

    const handleSubmitPr = async () => {
        setIsSubmitting(true);
        setErrorMessage(null);
        const branchName = `dashboard/update-${Date.now()}`;
        let branchCreated = false;

        try {
            setStatusMessage(`Creating feature branch '${branchName}'...`);
            await createBranch(token, branchName, "main");
            branchCreated = true;

            for (const upload of pendingUploads) {
                setStatusMessage(`Uploading asset ${upload.targetPath}...`);
                await commitFile(token, branchName, upload.targetPath, upload.base64Content, `Upload asset ${upload.targetPath} via Dashboard`, true);
            }
            for (const deletePath of pendingDeletes) {
                setStatusMessage(`Removing ${deletePath}...`);
                await deleteFile(token, branchName, deletePath, `Remove asset ${deletePath} via Dashboard`);
            }
            for (const change of pendingChanges) {
                setStatusMessage(`Committing ${change.filePath}...`);
                await commitFile(token, branchName, change.filePath, change.generatedContent, `Update ${change.filePath} via Dashboard`, false);
            }

            setStatusMessage("Opening Pull Request on GitHub...");
            const sections = [
                prDescription,
                `### Changed Files:\n${pendingChanges.map((c) => `- \`${c.filePath}\` - ${c.description}`).join("\n")}`,
                pendingUploads.length > 0 ? `### New Media Assets:\n${pendingUploads.map((u) => `- \`${u.targetPath}\``).join("\n")}` : "",
                pendingDeletes.length > 0 ? `### Removed Assets:\n${pendingDeletes.map((d) => `- \`${d}\``).join("\n")}` : "",
                "*Created with Raider Robotics Dashboard*",
            ].filter(Boolean);

            const pr = await createPullRequest(token, branchName, prTitle.trim(), sections.join("\n\n"), "main");
            branchCreated = false;
            setCreatedPr(pr);
            setStatusMessage(null);
            onPrCreatedSuccess();
        } catch (err: unknown) {
            if (branchCreated) await deleteBranch(token, branchName).catch(() => {});
            setErrorMessage(err instanceof Error ? err.message : "Failed to create Pull Request.");
            setStatusMessage(null);
        } finally {
            setIsSubmitting(false);
        }
    };

    const stats = [
        { label: "Data Files to Update", value: pendingChanges.length, valueClass: "text-xl font-black text-white" },
        { label: "New Media Uploads", value: pendingUploads.length, valueClass: "text-xl font-black text-white" },
        ...(pendingDeletes.length > 0 ? [{ label: "Assets to Remove", value: pendingDeletes.length, valueClass: "text-xl font-black text-red-400" }] : []),
        { label: "Target Branch", value: "main", valueClass: "text-sm font-mono font-bold text-[#c5050c]" },
    ];

    return (
        <div className="modal-overlay">
            <div className="dash-card w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl relative">
                <div className="p-5 border-b border-[#2b2b2b] flex items-center justify-between">
                    <div>
                        <span className="dash-eyebrow block">Pull Request Review</span>
                        <h2 className="text-xl font-black uppercase text-white">Review Changes &amp; Submit PR</h2>
                    </div>
                    <button onClick={onClose} disabled={isSubmitting} className="text-gray-400 hover:text-white p-1 cursor-pointer transition-colors" aria-label="Close">
                        ✕
                    </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-6">
                    {createdPr ? (
                        <div className="bg-emerald-950/40 border border-emerald-600/50 p-6 flex flex-col items-center text-center gap-3">
                            <span className="w-12 h-12 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xl font-bold">✓</span>
                            <h3 className="text-xl font-bold text-white">Pull Request Created Successfully!</h3>
                            <p className="text-xs text-gray-300">
                                PR <strong className="text-white">#{createdPr.number}</strong> has been opened into <code className="text-emerald-400">main</code>.
                            </p>
                            <p className="text-xs text-gray-400 max-w-md">
                                The dashboard diff baseline has been automatically reset. You can now close this review and immediately make and submit subsequent changes.
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-3 mt-3">
                                <a
                                    href={createdPr.html_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bg-[#1e1e20] hover:bg-[#2b2b2b] border border-[#3b3b3e] text-white text-xs font-bold uppercase tracking-widest px-5 py-2.5 transition-colors inline-flex items-center gap-2"
                                >
                                    View PR #{createdPr.number} on GitHub &rarr;
                                </a>
                                <button type="button" onClick={onClose} className="btn-primary px-5 py-2.5">
                                    Start New Changes
                                </button>
                            </div>
                        </div>
                    ) : (
                        <>
                            {errorMessage && (
                                <div className="p-3 bg-red-950/60 border border-red-700/60 text-red-200 text-xs">
                                    <strong className="block font-bold uppercase">Submission Failed</strong>
                                    <span>{errorMessage}</span>
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {stats.map((s) => (
                                    <div key={s.label} className="dash-stat-box">
                                        <span className="text-[10px] text-gray-400 uppercase font-bold block mb-1">{s.label}</span>
                                        <span className={s.valueClass}>{s.value}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-col gap-3">
                                <div>
                                    <label className="dash-label">Pull Request Title</label>
                                    <input type="text" value={prTitle} onChange={(e) => setPrTitle(e.target.value)} className="dash-input" />
                                </div>
                                <div>
                                    <label className="dash-label">Pull Request Description</label>
                                    <textarea rows={2} value={prDescription} onChange={(e) => setPrDescription(e.target.value)} className="dash-textarea" />
                                </div>
                            </div>

                            {statusMessage && (
                                <div className="p-3 bg-blue-950/40 border border-blue-700/50 text-blue-200 text-xs flex items-center gap-2">
                                    <span className="animate-spin inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                                    <span>{statusMessage}</span>
                                </div>
                            )}
                        </>
                    )}
                </div>

                <div className="p-4 border-t border-[#2b2b2b] flex items-center justify-end gap-3 bg-[#111113]">
                    {createdPr ? (
                        <button onClick={onClose} className="btn-primary px-5 py-2.5">Start New Changes / Close</button>
                    ) : (
                        <>
                            <button onClick={onClose} disabled={isSubmitting} className="text-gray-400 hover:text-white text-xs font-bold uppercase tracking-wider px-4 py-2 cursor-pointer">
                                Cancel
                            </button>
                            <button onClick={handleSubmitPr} disabled={!canSubmit} className="btn-primary disabled:opacity-50 px-6 py-2.5 flex items-center gap-2">
                                {isSubmitting ? (
                                    <>
                                        <span className="animate-spin inline-block w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full" />
                                        <span>Submitting to GitHub...</span>
                                    </>
                                ) : (
                                    <span>Create Pull Request</span>
                                )}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
