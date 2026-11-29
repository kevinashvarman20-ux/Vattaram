import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { DemoBanner } from "@/components/common/DemoBanner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function AdminSettingsPage() {
  const { t } = useTranslation(["admin", "common"]);
  const { currentUser, validationLogs, uiLanguage, saveProfileUpdates } =
    useAppSettings();

  const [draftAdminName, setDraftAdminName] = useState<string | null>(null);
  const adminName = draftAdminName ?? currentUser.name;
  const [requireManualApproval, setRequireManualApproval] = useState(true);
  const [notifyOnSubmission, setNotifyOnSubmission] = useState(true);
  const [strictRlsBanner, setStrictRlsBanner] = useState(true);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin:settings.title")}
        description={t("admin:settings.subtitle")}
      />

      <DemoBanner />

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-secondary p-1">
          <TabsTrigger value="profile">{t("admin:settings.tabs.profile")}</TabsTrigger>
          <TabsTrigger value="permissions">
            {t("admin:settings.tabs.permissions")}
          </TabsTrigger>
          <TabsTrigger value="verification">
            {t("admin:settings.tabs.verification")}
          </TabsTrigger>
          <TabsTrigger value="notifications">
            {t("admin:settings.tabs.notifications")}
          </TabsTrigger>
          <TabsTrigger value="security">{t("admin:settings.tabs.security")}</TabsTrigger>
          <TabsTrigger value="audit">{t("admin:settings.tabs.audit")}</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("common:roles.admin")}</Label>
              <Input
                value={adminName}
                onChange={(e) => setDraftAdminName(e.target.value)}
                className="min-h-[44px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("admin:settings.emailLabel")}</Label>
              <Input
                readOnly
                value={currentUser.email}
                className="min-h-[44px] bg-background"
              />
            </div>
          </div>
          <Button
            onClick={() => {
              const cleanName = adminName.trim();
              if (!cleanName) {
                toast.error(t("common:validation.required"));
                return;
              }
              void saveProfileUpdates({ fullName: cleanName }).then((ok) => {
                if (ok) {
                  setDraftAdminName(null);
                  toast.success(t("common:toast.saved"));
                }
              });
            }}
          >
            {t("common:actions.save")}
          </Button>
        </TabsContent>

        <TabsContent value="permissions" className="rounded-xl border border-border bg-card p-6 space-y-3 text-sm">
          <p className="text-muted-foreground">
            {t("admin:settings.permissionsNote")}
          </p>
        </TabsContent>

        <TabsContent value="verification" className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="manual-approve">
              {t("admin:settings.manualApprovalLabel")}
            </Label>
            <Switch
              id="manual-approve"
              checked={requireManualApproval}
              onCheckedChange={setRequireManualApproval}
            />
          </div>
        </TabsContent>

        <TabsContent value="notifications" className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="notify-subs">
              {t("admin:settings.notifySubmissionLabel")}
            </Label>
            <Switch
              id="notify-subs"
              checked={notifyOnSubmission}
              onCheckedChange={setNotifyOnSubmission}
            />
          </div>
        </TabsContent>

        <TabsContent value="security" className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="rls-guard">
              {t("admin:settings.strictSecurityLabel")}
            </Label>
            <Switch
              id="rls-guard"
              checked={strictRlsBanner}
              onCheckedChange={setStrictRlsBanner}
            />
          </div>
        </TabsContent>

        <TabsContent value="audit" className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("common:labels.localName")}</TableHead>
                <TableHead>{t("common:labels.status")}</TableHead>
                <TableHead>{t("common:labels.date")}</TableHead>
                <TableHead>{t("common:labels.remarks")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {validationLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="font-tamil font-medium">
                    {log.expression}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={log.newStatus} />
                  </TableCell>
                  <TableCell className="font-mono text-xs">{log.reviewedAt}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {uiLanguage === "ta" ? log.remarksTa : log.remarksEn}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </div>
  );
}
