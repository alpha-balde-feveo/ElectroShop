/** Image de remplacement intégrée : aucun service externe à appeler. */
const PLACEHOLDER = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><g fill="none" stroke="#98a4bb" stroke-width="10" stroke-linejoin="round"><path d="M110 150l90-45 90 45v100l-90 45-90-45z"/><path d="M110 150l90 45 90-45M200 195v100"/></g></svg>'
)}`;

export function buildImageUrl(raw?: string): string {
  if (!raw) {
    return PLACEHOLDER;
  }
  if (raw.startsWith("http") || raw.startsWith("data:")) return raw;

  const base = import.meta.env.VITE_API_URL as string | undefined;
  if (!base) return raw;

  const normalized = raw.startsWith("/") ? raw : `/${raw}`;
  return `${base}${normalized}`;
}
