export interface IntegrationStatus {
  supabase_configured: boolean;
  openrouter_configured: boolean;
  database_status: "not_initialized" | "configured_not_verified";
  note: string;
}

export interface HealthResponse {
  status: "ok";
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  integrations: IntegrationStatus;
}
