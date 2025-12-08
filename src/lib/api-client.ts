import { ApiResponse } from "../../shared/types"
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...init })
  const json = (await res.json()) as ApiResponse<T>
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Request failed with status ${res.status}`);
  }
  if (json.data === undefined) {
    // Handle cases where success is true but data is missing, which might be valid for some endpoints (e.g., DELETE)
    // For this app, we will assume data is always expected on success.
    throw new Error('Response successful but data is missing.');
  }
  return json.data;
}