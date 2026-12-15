import JSZip from "jszip";
import type { ProjectFiles } from "./files";

/** Packs project files into a ZIP under a single root folder. */
export async function createZip(files: ProjectFiles, rootName: string): Promise<Buffer> {
  const zip = new JSZip();
  const root = zip.folder(rootName);
  if (!root) throw new Error("Could not create ZIP root folder");
  const fixedDate = new Date("2020-01-01T00:00:00Z");
  for (const [p, body] of Object.entries(files)) root.file(p, body, { date: fixedDate });
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 9 } });
}
