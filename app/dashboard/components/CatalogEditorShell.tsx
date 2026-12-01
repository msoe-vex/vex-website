"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { isLocalAssetUrl } from "@/app/util/assetPolicy";

export interface CatalogItemMeta {
    key: string;
    title: string;
    subtitle: string;
    imageSrc: string;
    imageClassName?: string;
    imageFrameClassName?: string;
    trailing?: ReactNode;
}

interface CatalogEditorShellProps<T> {
    listTitle: string;
    addLabel: string;
    onAdd: () => void;
    filterSlot?: ReactNode;
    items: T[];
    getItemMeta: (item: T, index: number) => CatalogItemMeta;
    isSelected: (item: T, index: number) => boolean;
    onSelect: (item: T, index: number) => void;
    editorEyebrow: string;
    editorTitle?: string;
    onDelete?: () => void;
    editorBody: ReactNode;
    preview?: ReactNode;
}

export default function CatalogEditorShell<T>({
    listTitle,
    addLabel,
    onAdd,
    filterSlot,
    items,
    getItemMeta,
    isSelected,
    onSelect,
    editorEyebrow,
    editorTitle,
    onDelete,
    editorBody,
    preview,
}: CatalogEditorShellProps<T>) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 dash-sidebar-card flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <h2 className="dash-section-title">{listTitle}</h2>
                    <button onClick={onAdd} className="btn-add">{addLabel}</button>
                </div>

                {filterSlot}

                <div className="dash-list-container">
                    {items.map((item, idx) => {
                        const meta = getItemMeta(item, idx);
                        return (
                            <div
                                key={meta.key}
                                onClick={() => onSelect(item, idx)}
                                className={`dash-list-item ${
                                    isSelected(item, idx) ? "dash-list-item-active" : "dash-list-item-inactive"
                                }`}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className={meta.imageFrameClassName ?? "relative w-10 h-10 bg-[#252525] border border-[#333] flex-shrink-0 overflow-hidden"}>
                                        <Image
                                            src={meta.imageSrc}
                                            alt={meta.title}
                                            fill
                                            sizes="40px"
                                            className={meta.imageClassName ?? "object-contain"}
                                            unoptimized={isLocalAssetUrl(meta.imageSrc)}
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold truncate leading-tight">{meta.title}</p>
                                        <p className="text-[10px] text-gray-400 truncate">{meta.subtitle}</p>
                                    </div>
                                </div>
                                {meta.trailing}
                            </div>
                        );
                    })}
                </div>
            </div>

            {editorTitle !== undefined && (
                <div className={`${preview ? "lg:col-span-5" : "lg:col-span-8"} dash-editor-card flex flex-col gap-4`}>
                    <div className="dash-editor-header">
                        <div>
                            <span className="dash-eyebrow">{editorEyebrow}</span>
                            <h3 className="text-lg font-bold text-white">{editorTitle}</h3>
                        </div>
                        {onDelete && (
                            <button onClick={onDelete} className="dash-delete-btn">Delete</button>
                        )}
                    </div>
                    {editorBody}
                </div>
            )}

            {preview && (
                <div className="lg:col-span-3 flex flex-col gap-3">
                    <span className="dash-preview-label">Live Card Preview</span>
                    <div>{preview}</div>
                </div>
            )}
        </div>
    );
}
