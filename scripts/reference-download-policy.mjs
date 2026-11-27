// Transport validation is separate from source-use review and publication rights.
export function publicImageURL(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password)
    throw new Error("public-https-image-without-credentials-required");
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.includes(":") ||
    /^\d+(\.\d+){3}$/.test(host)
  )
    throw new Error("public-image-host-required");
  // Width/format/cache parameters are ordinary public image URLs, not a reason
  // to reject an otherwise reviewed source. Never log credentials or signed URLs.
  return url;
}
export function acquisitionDecision(item) {
  if (item.localPath) return "already-saved";
  if (item.sourceRestriction === "download-prohibited")
    return "source-prohibits-download";
  if (
    ![
      "personal-download-permitted",
      "statutory-personal-research-checked",
    ].includes(item.personalUseCondition?.decision) ||
    !item.personalUseCondition?.evidence
  )
    return "needs-personal-use-review";
  return "eligible";
}
