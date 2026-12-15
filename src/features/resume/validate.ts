export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export const MAX_RESUME_TEXT_CHARS = 60_000;
export type ResumeKind = "pdf" | "docx";

export type ResumeValidation = { ok: true; kind: ResumeKind } | { ok: false; message: string };

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04]; // PK\x03\x04 (DOCX is a ZIP container)

const startsWith = (bytes: Uint8Array, magic: number[]) => magic.every((b, i) => bytes[i] === b);

/** Validates extension, size, declared MIME type and file signature. Treats the upload as untrusted. */
export function validateResumeFile(file: { name: string; size: number; type: string }, head: Uint8Array): ResumeValidation {
  if (file.size <= 0) return { ok: false, message: "The file is empty." };
  if (file.size > MAX_RESUME_BYTES) return { ok: false, message: `The file is larger than ${MAX_RESUME_BYTES / 1024 / 1024} MB.` };
  const ext = file.name.toLowerCase().split(".").pop();
  if (ext !== "pdf" && ext !== "docx") return { ok: false, message: "Only PDF and DOCX resumes are supported." };

  const okMime = (allowed: string[]) => !file.type || file.type === "application/octet-stream" || allowed.includes(file.type);
  if (ext === "pdf") {
    if (!okMime(["application/pdf"])) return { ok: false, message: "The file type does not match a PDF." };
    if (!startsWith(head, PDF_MAGIC)) return { ok: false, message: "This doesn't look like a valid PDF file." };
    return { ok: true, kind: "pdf" };
  }
  if (!okMime(["application/vnd.openxmlformats-officedocument.wordprocessingml.document"])) {
    return { ok: false, message: "The file type does not match a DOCX document." };
  }
  if (!startsWith(head, ZIP_MAGIC)) return { ok: false, message: "This doesn't look like a valid DOCX file." };
  return { ok: true, kind: "docx" };
}
