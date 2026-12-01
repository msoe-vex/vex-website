import fs from "fs";
import path from "path";
import { ALLOWED_RASTER_EXTENSIONS } from "../app/util/assetPolicy";

async function generateFeatures() {
    const featuresDir = path.join(process.cwd(), "public/assets/features");
    const files = fs.readdirSync(featuresDir)
        .filter((file) =>
            (ALLOWED_RASTER_EXTENSIONS as readonly string[]).includes(
                path.extname(file).toLowerCase()
            )
        )
        .sort();

    const output = `const features: string[] = ${JSON.stringify(files)};

export default features;
`;

    fs.writeFileSync(
        path.join(process.cwd(), "app/data/features.ts"),
        output
    );

    console.log(`Generated ${files.length} features in app/data/features.ts`);
}

export default generateFeatures;