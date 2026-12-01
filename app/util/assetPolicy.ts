export const ASSET_DIRECTORIES = ["assets/members", "assets/projects", "assets/donors", "assets/features"] as const;
export type AssetDirectory = (typeof ASSET_DIRECTORIES)[number];

export const ALLOWED_RASTER_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"] as const;

export const ASSET_POLICIES: Record<AssetDirectory, { maxDimension: number; quality: number }> = {
    "assets/members": { maxDimension: 400, quality: 0.8 },
    "assets/projects": { maxDimension: 960, quality: 0.8 },
    "assets/donors": { maxDimension: 400, quality: 0.85 },
    "assets/features": { maxDimension: 1280, quality: 0.78 },
};

export function getAssetWebPath(directory: AssetDirectory, filename: string): string {
    return `/${directory}/${filename}`;
}

export function isLocalAssetUrl(src: string): boolean {
    return src.startsWith("data:") || src.startsWith("blob:");
}
