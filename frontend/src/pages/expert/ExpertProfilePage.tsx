import { LogOut } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function ExpertProfilePage() {
  const { t } = useTranslation(["expert", "common"]);
  const { currentUser, uiLanguage, setUiLanguage, signOut, saveProfileUpdates } =
    useAppSettings();
  const navigate = useNavigate();
  const [draftName, setDraftName] = useState<string | null>(null);
  const name = draftName ?? currentUser.name;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={t("expert:profile.title")}
        description={t("expert:profile.subtitle")}
        actions={
          <Button
            type="button"
            variant="outline"
            className="min-h-[44px]"
            onClick={() => {
              void signOut().then(() => navigate("/login"));
            }}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {t("common:nav.logout")}
          </Button>
        }
      />

      <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <div className="space-y-1.5">
          <Label>{t("common:roles.expert")}</Label>
          <Input
            value={name}
            onChange={(e) => setDraftName(e.target.value)}
            className="min-h-[44px]"
          />
        </div>

        <div className="space-y-1.5">
          <Label>{t("expert:profile.specialtyLabel")}</Label>
          <Input
            readOnly
            value={t("expert:profile.specialtyValue")}
            className="min-h-[44px] bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <Label>{t("common:language.toggleLabel")}</Label>
          <Select
            value={uiLanguage}
            onValueChange={(val) => setUiLanguage(val === "ta" ? "ta" : "en")}
          >
            <SelectTrigger className="min-h-[44px] sm:w-60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ta">{t("common:language.tamil")}</SelectItem>
              <SelectItem value="en">{t("common:language.english")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          className="min-h-[44px]"
          onClick={() => {
            const cleanName = name.trim();
            if (!cleanName) {
              toast.error(t("common:validation.required"));
              return;
            }
            void saveProfileUpdates({
              fullName: cleanName,
              preferredLanguage: uiLanguage,
            }).then((ok) => {
              if (ok) {
                setDraftName(null);
                toast.success(t("common:toast.saved"));
              }
            });
          }}
        >
          {t("common:actions.save")}
        </Button>
      </div>
    </div>
  );
}
