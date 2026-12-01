import Image from "next/image";
import Link from "next/link";
import type { Member } from "@/app/data/members";
import type { Project } from "@/app/data/projects";
import locales from "@/app/data/locales";

export function safeHref(url?: string): string | undefined {
    if (!url) return undefined;
    try {
        const parsed = new URL(url);
        return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.toString() : undefined;
    } catch {
        return undefined;
    }
}

function isLocalDataUrl(src: string): boolean {
    return src.startsWith("data:") || src.startsWith("blob:");
}

interface MemberCardProps {
    member: Member;
    imageSrc?: string;
    isSelected?: boolean;
    href?: string;
    ctaText?: string;
    showLinks?: boolean;
    eagerImage?: boolean;
    thumbSizeClass?: string;
}

export function MemberCard({
    member,
    imageSrc = member.image,
    isSelected = false,
    href,
    ctaText,
    showLinks = false,
    eagerImage = false,
    thumbSizeClass = "w-24 h-24 sm:w-28 sm:h-28",
}: MemberCardProps) {
    const githubHref = showLinks && !href ? safeHref(member.github) : undefined;
    const linkedinHref = showLinks && !href ? safeHref(member.linkedin) : undefined;

    const body = (
        <>
            <div className="card-content-body">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {member.subsystems.map((sub) => (
                            <span key={sub} className="subsystem-tag">
                                {sub}
                            </span>
                        ))}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                        {isSelected && <span className="badge-selected">Selected</span>}
                        {member.gradYear != null && (
                            <span className="text-xs text-gray-400">
                                {member.status === "alumni"
                                    ? `Alumni (${member.gradYear})`
                                    : `Class of ${member.gradYear}`}
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex items-start gap-4">
                    {imageSrc && (
                        <div className={`chamfer-thumb-outer ${thumbSizeClass} flex-shrink-0`}>
                            <div className="chamfer-thumb-inner bg-[#222226]">
                                <Image
                                    src={imageSrc}
                                    alt={member.name}
                                    fill
                                    loading={eagerImage ? "eager" : "lazy"}
                                    sizes="(max-width: 640px) 96px, 112px"
                                    unoptimized={isLocalDataUrl(imageSrc)}
                                    className="object-cover object-center"
                                />
                            </div>
                        </div>
                    )}
                    <div className="flex flex-col flex-1 min-w-0">
                        <h2 className="text-lg sm:text-xl font-bold text-white group-hover:text-[#f87171] transition-colors leading-tight">
                            {member.name}
                        </h2>
                        <div className="text-xs text-[#f87171] font-semibold mt-0.5">{member.role}</div>
                        {member.major && <div className="text-xs text-gray-400 mt-1">{member.major}</div>}
                        {member.contributions && (
                            <p className="text-xs text-gray-300 leading-relaxed mt-2 line-clamp-3">
                                {member.contributions}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {ctaText && (
                <div className="card-prompt-bar">
                    <span>{ctaText}</span>
                    <span>→</span>
                </div>
            )}

            {(githubHref || linkedinHref) && (
                <div className="p-3 bg-[#141416] border-t border-[#2b2b2b] flex items-center gap-4 text-xs font-bold uppercase tracking-wider">
                    {githubHref && (
                        <a
                            href={githubHref}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#f87171] hover:text-white flex items-center gap-1 transition-colors"
                        >
                            <span>GitHub</span>
                            <span>↗</span>
                        </a>
                    )}
                    {linkedinHref && (
                        <a
                            href={linkedinHref}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#0A66C2] hover:text-white flex items-center gap-1 transition-colors"
                        >
                            <span>LinkedIn</span>
                            <span>↗</span>
                        </a>
                    )}
                </div>
            )}
        </>
    );

    return (
        <div className={`chamfer-card-outer group ${href ? "hover:z-20" : ""} h-full ${isSelected ? "selected" : ""}`}>
            {href ? (
                <Link
                    href={href}
                    className="chamfer-card-inner bg-[#161619] flex flex-col justify-between overflow-hidden cursor-pointer h-full"
                >
                    {body}
                </Link>
            ) : (
                <div
                    id={member.id}
                    className="chamfer-card-inner bg-[#161616] flex flex-col justify-between overflow-hidden h-full"
                >
                    {body}
                </div>
            )}
        </div>
    );
}

interface ProjectCardProps {
    project: Project;
    imageSrc?: string;
    isSelected?: boolean;
    href?: string;
    ctaText?: string;
    maxHighlights?: number;
    showSourceLink?: boolean;
    eagerImage?: boolean;
    showPriority?: boolean;
}

export function ProjectCard({
    project,
    imageSrc = project.image,
    isSelected = false,
    href,
    ctaText,
    maxHighlights,
    showSourceLink = false,
    eagerImage = false,
    showPriority = false,
}: ProjectCardProps) {
    const visibleHighlights =
        maxHighlights != null ? project.highlights?.slice(0, maxHighlights) : project.highlights;
    const sourceHref = showSourceLink ? safeHref(project.githubUrl) : undefined;

    const body = (
        <>
            <div className="flex flex-col flex-1">
                <div className="relative h-44 w-full bg-[#0d0d0d] flex items-center justify-center p-4 border-b border-[#26262b] overflow-hidden flex-shrink-0">
                    <div className="badge-season absolute top-2 left-2 z-10 px-2 py-0.5">{project.season}</div>
                    {isSelected && <div className="absolute top-2 right-2 badge-selected z-10">Selected</div>}
                    {showPriority && !isSelected && (
                        <span className="absolute top-2 right-2 text-[10px] font-mono text-gray-400 z-10">
                            Priority #{project.orderIndex}
                        </span>
                    )}
                    {imageSrc && (
                        <Image
                            src={imageSrc}
                            alt={project.title}
                            width={150}
                            height={95}
                            loading={eagerImage ? "eager" : "lazy"}
                            unoptimized={isLocalDataUrl(imageSrc)}
                            className="opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
                            style={{ width: "auto", height: "auto", maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
                        />
                    )}
                </div>

                <div className="card-content-body">
                    <h2 className="text-xl font-bold text-white group-hover:text-[#f87171] transition-colors">
                        {project.title}
                    </h2>
                    <p className="text-xs text-gray-300 leading-relaxed">{project.description}</p>

                    {visibleHighlights && visibleHighlights.length > 0 && (
                        <div className="flex flex-col gap-1.5 pt-2 border-t border-[#26262b]">
                            <span className="pub-subsection-label">{locales.projects.technicalHighlights}</span>
                            <ul className="text-xs text-gray-300 list-disc list-inside space-y-1">
                                {visibleHighlights.map((item, idx) => (
                                    <li key={idx}>{item}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {project.awards && project.awards.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-2 mt-auto">
                            {project.awards.map((award, idx) => (
                                <span key={idx} className="badge-award">
                                    {award}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {ctaText && (
                <div className="card-prompt-bar">
                    <span>{ctaText}</span>
                    <span>→</span>
                </div>
            )}

            {sourceHref && (
                <div className="p-4 bg-[#111114] border-t border-[#26262b] flex items-center justify-between">
                    <a href={sourceHref} target="_blank" rel="noreferrer" className="section-link">
                        {locales.projects.sourceLink} ↗
                    </a>
                </div>
            )}
        </>
    );

    return (
        <div className={`chamfer-card-outer group shadow-xl h-full ${href ? "hover:z-20" : ""} ${isSelected ? "selected" : ""}`}>
            {href ? (
                <Link
                    href={href}
                    className="chamfer-card-inner bg-[#181818] flex flex-col justify-between overflow-hidden cursor-pointer h-full"
                >
                    {body}
                </Link>
            ) : (
                <article
                    id={project.id}
                    className="chamfer-card-inner bg-[#161619] flex flex-col justify-between overflow-hidden h-full"
                >
                    {body}
                </article>
            )}
        </div>
    );
}
