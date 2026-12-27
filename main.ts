// Sandbox entry: copy the committed PREDICTED.json from the bot
// directory to the output directory so the checker can read it.
import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

await mkdir(outputDir, { recursive: true });
await copyFile(join(botDir, "PREDICTED.json"), join(outputDir, "PREDICTED.json"));
console.log("PREDICTED.json copied to output");
