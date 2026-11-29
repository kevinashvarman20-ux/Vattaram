import { apiRequest } from "@/services/apiClient";
import type { HealthResponse } from "@/types/health";

/** Fetch live health diagnostics from GET /api/v1/health. */
export async function fetchBackendHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/health", { method: "GET" });
}
