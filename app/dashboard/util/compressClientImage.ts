/**
 * Client-side browser image compression utility.
 * Resizes large raw images (from phone cameras, high-res DSLR) using an HTML Canvas
 * before transmitting to GitHub via API.
 */

export type SupportedImageMime =
    | "image/jpeg"
    | "image/png"
    | "image/webp";

export interface CompressedImageResult {
    dataUrl: string;
    base64Data: string;
    mimeType: SupportedImageMime;
    extension: "jpg" | "png" | "webp";
}

const MIME_TO_EXT: Record<SupportedImageMime, "jpg" | "png" | "webp"> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
};

const MAX_INPUT_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export async function compressClientImage(
    file: File,
    maxDimension: number = 1200,
    quality: number = 0.85
): Promise<CompressedImageResult> {
    if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg")) {
        throw new Error("SVG uploads are not supported for security reasons. Please upload a PNG, JPG, or WebP image.");
    }

    if (file.size > MAX_INPUT_FILE_BYTES) {
        throw new Error("Image file exceeds the 25 MB maximum size limit.");
    }

    const objectUrl = URL.createObjectURL(file);
    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new window.Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error("Failed to decode image file."));
            image.src = objectUrl;
        });

        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;

        let targetWidth = width;
        let targetHeight = height;

        if (width > maxDimension || height > maxDimension) {
            if (width > height) {
                targetWidth = maxDimension;
                targetHeight = Math.round((height * maxDimension) / width);
            } else {
                targetHeight = maxDimension;
                targetWidth = Math.round((width * maxDimension) / height);
            }
        }

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
            throw new Error("Canvas 2D context is unavailable.");
        }

        // Smooth resampling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        // Prefer WebP when supported (smallest payload with transparency); fall back to PNG/JPEG
        let outputMime: SupportedImageMime = "image/webp";
        let dataUrl = canvas.toDataURL(outputMime, quality);

        if (!dataUrl.startsWith("data:image/webp")) {
            outputMime = file.type === "image/png" ? "image/png" : "image/jpeg";
            dataUrl = canvas.toDataURL(outputMime, quality);
        }

        const commaIdx = dataUrl.indexOf(",");
        if (commaIdx === -1) {
            throw new Error("Failed to encode compressed image.");
        }
        const base64Data = dataUrl.slice(commaIdx + 1);

        return {
            dataUrl,
            base64Data,
            mimeType: outputMime,
            extension: MIME_TO_EXT[outputMime],
        };
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}
