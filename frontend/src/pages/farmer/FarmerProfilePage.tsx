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
import { Switch } from "@/components/ui/switch";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function FarmerProfilePage() {
  const { t } = useTranslation(["farmer", "common"]);
  const {
    currentUser,
    uiLanguage,
    setUiLanguage,
    speechLanguage,
    setSpeechLanguage,
    selectedDistrictId,
    setSelectedDistrictId,
    consentToStore,
    setConsentToStore,
    autoPlaySpeech,
    setAutoPlaySpeech,
    districts,
    signOut,
    saveProfileUpdates,
  } = useAppSettings();
  const navigate = useNavigate();

  const [draftName, setDraftName] = useState<string | null>(null);
  const displayName = draftName ?? currentUser.name;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        title={t("farmer:profile.title")}
        description={t("farmer:profile.subtitle")}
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

      {/* Personal Information */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground">
          {t("farmer:profile.personalSection")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="farmer-name">{t("farmer:profile.nameLabel")}</Label>
            <Input
              id="farmer-name"
              value={displayName}
              onChange={(e) => setDraftName(e.target.value)}
              className="min-h-[44px]"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("farmer:profile.districtLabel")}</Label>
            <Select
              value={selectedDistrictId}
              onValueChange={setSelectedDistrictId}
            >
              <SelectTrigger className="min-h-[44px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {districts.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {uiLanguage === "ta" ? d.nameTa : d.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* Independent Language & Speech Settings */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-foreground">
            {t("farmer:profile.languageSection")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t("farmer:profile.languageNote")}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("farmer:profile.uiLangLabel")}</Label>
            <Select
              value={uiLanguage}
              onValueChange={(val) => setUiLanguage(val === "ta" ? "ta" : "en")}
            >
              <SelectTrigger className="min-h-[44px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ta">{t("common:language.tamil")}</SelectItem>
                <SelectItem value="en">{t("common:language.english")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>{t("farmer:profile.speechLangLabel")}</Label>
            <Select
              value={speechLanguage}
              onValueChange={(val) =>
                setSpeechLanguage(val === "en-IN" ? "en-IN" : "ta-IN")
              }
            >
              <SelectTrigger className="min-h-[44px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ta-IN">
                  {t("common:language.speechTamil")}
                </SelectItem>
                <SelectItem value="en-IN">
                  {t("common:language.speechEnglish")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
          <Label htmlFor="auto-playback" className="text-sm font-normal">
            {t("farmer:profile.audioPlaybackLabel")}
          </Label>
          <Switch
            id="auto-playback"
            checked={autoPlaySpeech}
            onCheckedChange={setAutoPlaySpeech}
          />
        </div>
      </section>

      {/* Privacy & Storage Consent */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground">
          {t("farmer:profile.privacySection")}
        </h2>
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor="consent-store" className="text-sm font-medium">
              {t("farmer:profile.consentLabel")}
            </Label>
            <p className="text-xs text-muted-foreground">
              {t("farmer:profile.consentHint")}
            </p>
          </div>
          <Switch
            id="consent-store"
            checked={consentToStore}
            onCheckedChange={setConsentToStore}
          />
        </div>
      </section>

      <div className="flex justify-end">
        <Button
          type="button"
          className="min-h-[44px] px-6"
          onClick={() => {
            const cleanName = displayName.trim();
            if (!cleanName) {
              toast.error(t("common:validation.required"));
              return;
            }
            void saveProfileUpdates({
              fullName: cleanName,
              districtId: selectedDistrictId,
              preferredLanguage: uiLanguage,
              speechLanguage,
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
