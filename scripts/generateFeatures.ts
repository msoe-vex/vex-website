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

    fs.writeFileSync(
        path.join(process.cwd(), "app/data/features.json"),
        JSON.stringify(files, null, 4) + "\n"
    );

    console.log(`Generated ${files.length} features in app/data/features.json`);
}

export default generateFeatures;
