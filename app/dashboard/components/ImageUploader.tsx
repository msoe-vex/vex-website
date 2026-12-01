"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { compressClientImage, type CompressedImageResult } from "../util/compressClientImage";
import { getAssetPolicy, getAssetWebPath, type AssetDirectory } from "@/app/util/assetPolicy";

export interface PendingUpload {
    targetPath: string; // e.g. "public/assets/members/john-doe.png"
    base64Content: string; // Raw base64 data without data:image/... prefix
    previewUrl: string; // Data URL for immediate preview
}

const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function getUploadPreview(pendingUploads: PendingUpload[], webPath?: string): string | undefined {
    if (!webPath) return undefined;
    return pendingUploads.find((u) => u.targetPath === `public${webPath}`)?.previewUrl;
}

export async function validateAndCompressUpload(
    file: File,
    targetDirectory: AssetDirectory
): Promise<CompressedImageResult | null> {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        alert("Please select a PNG, JPG, or WebP image.");
        return null;
    }
    const policy = getAssetPolicy(targetDirectory);
    return compressClientImage(file, policy.maxDimension, policy.quality);
}

interface ImageUploaderProps {
    currentPath?: string;
    previewOverride?: string;
    targetDirectory: AssetDirectory;
    itemIdentifier: string;
    onImageSelected: (imagePath: string, pendingUpload?: PendingUpload) => void;
}

export default function ImageUploader({
    currentPath,
    previewOverride,
    targetDirectory,
    itemIdentifier,
    onImageSelected,
}: ImageUploaderProps) {
    const [preview, setPreview] = useState<string | null>(previewOverride || currentPath || null);
    const [prevCurrentPath, setPrevCurrentPath] = useState(currentPath);
    const [prevOverride, setPrevOverride] = useState(previewOverride);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    if (currentPath !== prevCurrentPath || previewOverride !== prevOverride) {
        setPrevCurrentPath(currentPath);
        setPrevOverride(previewOverride);
        setPreview(previewOverride || currentPath || null);
    }

    const handleFile = async (file: File) => {
        try {
            const compressed = await validateAndCompressUpload(file, targetDirectory);
            if (!compressed) return;

            let ext = compressed.extension;
            if (currentPath) {
                const currentExt = currentPath.split(".").pop()?.toLowerCase();
                if (currentExt === "png" && compressed.extension === "png") ext = "png";
                else if ((currentExt === "jpg" || currentExt === "jpeg") && compressed.extension === "jpg") {
                    ext = currentExt as "jpg";
                }
            }

            const cleanId = (itemIdentifier || "upload").toLowerCase().replace(/[^a-z0-9_-]/g, "-");
            const webPath = getAssetWebPath(targetDirectory, `${cleanId}.${ext}`);

            setPreview(compressed.dataUrl);
            onImageSelected(webPath, {
                targetPath: `public${webPath}`,
                base64Content: compressed.base64Data,
                previewUrl: compressed.dataUrl,
            });
            if (fileInputRef.current) fileInputRef.current.value = "";
        } catch (err) {
            console.error("Image processing error", err);
            alert(err instanceof Error ? err.message : "Failed to process image file.");
        }
    };

    return (
        <div className="flex flex-col gap-2">
            <label className="dash-preview-label">Image Asset</label>

            <div className="flex items-center gap-4">
                <div className="relative w-20 h-20 bg-[#202022] border border-[#333333] flex-shrink-0 flex items-center justify-center overflow-hidden">
                    {preview ? (
                        <Image
                            src={preview}
                            alt="Preview"
                            fill
                            sizes="80px"
                            className="object-cover"
                            unoptimized={preview.startsWith("data:") || preview.startsWith("blob:")}
                        />
                    ) : (
                        <span className="text-[10px] text-gray-500 uppercase font-bold text-center px-1">
                            No image
                        </span>
                    )}
                </div>

                <div
                    onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
                    }}
                    className={`flex-1 border-2 border-dashed p-3 text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-1 ${
                        isDragging
                            ? "border-[#c5050c] bg-[#c5050c]/10"
                            : "border-[#333333] hover:border-gray-500 bg-[#19191c]"
                    }`}
                    onClick={() => fileInputRef.current?.click()}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                            if (e.target.files?.[0]) handleFile(e.target.files[0]);
                        }}
                    />
                    <span className="text-xs font-semibold text-gray-200">
                        Drag photo here or <span className="text-[#c5050c] underline">Browse</span>
                    </span>
                    <span className="text-[10px] text-gray-500">
                        PNG, JPG, WebP (Saved to public/{targetDirectory}/)
                    </span>
                </div>
            </div>

            <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] text-gray-500 uppercase font-bold">Presets:</span>
                {["/branding/RR_Icon.png", "/branding/RR_Logo.png"].map((preset) => (
                    <button
                        key={preset}
                        type="button"
                        onClick={() => {
                            setPreview(preset);
                            onImageSelected(preset);
                            if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        className="text-[10px] px-2 py-0.5 bg-[#252525] hover:bg-[#333333] text-gray-300 font-mono"
                    >
                        {preset.split("/").pop()}
                    </button>
                ))}
            </div>
        </div>
    );
}
