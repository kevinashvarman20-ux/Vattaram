import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  RefreshCw,
  Server,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApiClientError } from "@/services/apiClient";
import { fetchBackendHealth } from "@/services/healthService";
import type { HealthResponse } from "@/types/health";
import { env } from "@/utils/env";

type HealthState =
  | { status: "loading" }
  | { status: "connected"; data: HealthResponse }
  | { status: "error"; message: string; code: string };

function toErrorHealthState(error: unknown): HealthState {
  if (error instanceof ApiClientError) {
    return {
      status: "error",
      message: error.message,
      code: error.code,
    };
  }
  return {
    status: "error",
    message: "Unexpected error while querying backend health.",
    code: "UNKNOWN_ERROR",
  };
}

/**
 * Phase 1 foundation status view verifying frontend tooling and live backend /api/v1/health connectivity.
 */
export function FoundationStatusPage() {
  const [health, setHealth] = useState<HealthState>({ status: "loading" });

  const handleRefresh = useCallback(async () => {
    setHealth({ status: "loading" });
    try {
      const data = await fetchBackendHealth();
      setHealth({ status: "connected", data });
    } catch (error) {
      setHealth(toErrorHealthState(error));
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchBackendHealth()
      .then((data) => {
        if (active) setHealth({ status: "connected", data });
      })
      .catch((error: unknown) => {
        if (active) setHealth(toErrorHealthState(error));
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      <section className="space-y-3">
        <Badge variant="secondary" className="font-mono text-xs">
          v0.1.0 · Phase 1 Scaffold
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          VATTARAM AgriVoice Foundation
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Core React, Vite, TypeScript, Tailwind CSS, shadcn/ui, and FastAPI
          project foundation. Tamil glyph check:{" "}
          <span className="font-tamil font-medium text-foreground">
            வேர்க்கடலை · நிலக்கடலை · மல்லாட்டை
          </span>
        </p>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Server className="h-4 w-4 text-primary" />
                Backend Health Status
              </CardTitle>
              <CardDescription className="font-mono text-xs">
                GET {env.apiBaseUrl}/health
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleRefresh()}
              disabled={health.status === "loading"}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  health.status === "loading" ? "animate-spin" : ""
                }`}
              />
              Refresh
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {health.status === "loading" && (
              <p className="text-sm text-muted-foreground">
                Checking backend API health endpoint...
              </p>
            )}

            {health.status === "connected" && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-verified">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {health.data.service} ({health.data.status.toUpperCase()})
                  </span>
                </div>
                <dl className="grid grid-cols-2 gap-2 rounded-md border border-border bg-secondary/50 p-3 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Version</dt>
                    <dd className="font-mono font-medium">{health.data.version}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Environment</dt>
                    <dd className="font-mono font-medium">
                      {health.data.environment}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Database State</dt>
                    <dd className="font-mono font-medium">
                      {health.data.integrations.database_status}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Supabase Env</dt>
                    <dd className="font-mono font-medium">
                      {health.data.integrations.supabase_configured
                        ? "Configured"
                        : "Not Configured"}
                    </dd>
                  </div>
                </dl>
                <p className="text-xs text-muted-foreground">
                  {health.data.integrations.note}
                </p>
              </div>
            )}

            {health.status === "error" && (
              <div className="space-y-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
                <div className="flex items-center gap-2 font-medium text-destructive">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Backend not reachable ({health.code})</span>
                </div>
                <p className="text-xs text-muted-foreground">{health.message}</p>
                <p className="font-mono text-xs text-muted-foreground">
                  Start backend: uvicorn app.main:app --reload --app-dir backend
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Database className="h-4 w-4 text-primary" />
              Phase 1 Configuration Checklist
            </CardTitle>
            <CardDescription>
              Frontend and backend remain independently executable without
              external credentials.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Frontend Stack</span>
              <span className="font-mono text-xs">React · Vite · TS · Tailwind</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">UI & Motion</span>
              <span className="font-mono text-xs">shadcn/ui · Lucide · Motion</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Routing</span>
              <span className="font-mono text-xs">React Router DOM</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Client Supabase Env</span>
              <span className="font-mono text-xs">
                {env.supabaseConfigured ? "Present" : "Unconfigured (Phase 3+)"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
