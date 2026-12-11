const fs = require("fs");
const path = require("path");

function processDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      processDir(fullPath);
    } else if (entry.name === "route.ts") {
      const content = fs.readFileSync(fullPath, "utf-8");
      if (!content.includes("export const runtime")) {
        const lines = content.split("\n");
        let insertIdx = 0;
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].startsWith("export const dynamic")) {
            insertIdx = i;
            break;
          }
        }
        lines.splice(insertIdx, 0, 'export const runtime = "nodejs";');
        fs.writeFileSync(fullPath, lines.join("\n"));
        console.log("Updated:", fullPath);
      }
    }
  }
}

processDir("app/api");
console.log("Done!");
