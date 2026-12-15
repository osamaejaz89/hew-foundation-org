import axios from "axios";

/**
 * Download a protected media/file URL with the stored Bearer token
 * and return a temporary blob object URL for <img> / new-tab use.
 */
export async function fetchAuthenticatedBlobUrl(
  url: string,
  fallbackMime = "application/octet-stream"
): Promise<string> {
  const token = localStorage.getItem("authToken");
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await axios.get(url, {
    responseType: "blob",
    headers: { Authorization: `Bearer ${token}` },
  });

  const contentType =
    response.headers?.["content-type"] || fallbackMime;
  const blob =
    response.data instanceof Blob
      ? response.data
      : new Blob([response.data], { type: contentType });

  return URL.createObjectURL(blob);
}

export function revokeBlobUrl(url?: string | null) {
  if (url && url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}
