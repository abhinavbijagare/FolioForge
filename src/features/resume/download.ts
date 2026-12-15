export function resumeDownloadResponse(fileName: string, fileData: Buffer): Response {
  const safeName = fileName.replace(/[\r\n"\\]/g, "_");
  const isPdf = safeName.toLowerCase().endsWith(".pdf");
  const contentType = isPdf
    ? "application/pdf"
    : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  return new Response(new Uint8Array(fileData), {
    headers: {
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Content-Length": String(fileData.length),
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
