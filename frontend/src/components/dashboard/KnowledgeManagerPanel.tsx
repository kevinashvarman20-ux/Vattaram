import { Archive, CheckCircle2, Pencil, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { SearchFilterBar } from "@/components/common/SearchFilterBar";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import type {
  KnowledgeArticle,
  KnowledgeCategory,
  KnowledgeReviewStatus,
} from "@/types/domain";

const CATEGORIES: KnowledgeCategory[] = [
  "crop_selection",
  "cultivation",
  "irrigation",
  "pest_management",
  "disease_awareness",
  "weather",
  "market_information",
  "government_schemes",
];

/**
 * Shared bilingual Agricultural Knowledge authoring and lifecycle review panel
 * used by both Administrator and Agricultural Expert dashboards.
 */
export function KnowledgeManagerPanel({
  allowArchive = true,
}: {
  allowArchive?: boolean;
}) {
  const { t } = useTranslation(["admin", "common"]);
  const { knowledgeArticles, uiLanguage, addOrUpdateKnowledge } =
    useAppSettings();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<KnowledgeArticle | null>(null);

  const [category, setCategory] = useState<KnowledgeCategory>("cultivation");
  const [titleEn, setTitleEn] = useState("");
  const [titleTa, setTitleTa] = useState("");
  const [contentEn, setContentEn] = useState("");
  const [contentTa, setContentTa] = useState("");
  const [sourceName, setSourceName] = useState("");
  const [reviewStatus, setReviewStatus] =
    useState<KnowledgeReviewStatus>("under_review");

  const openAdd = () => {
    setEditing(null);
    setCategory("cultivation");
    setTitleEn("");
    setTitleTa("");
    setContentEn("");
    setContentTa("");
    setSourceName("Expert Review Draft");
    setReviewStatus("under_review");
    setModalOpen(true);
  };

  const openEdit = (article: KnowledgeArticle) => {
    setEditing(article);
    setCategory(article.category);
    setTitleEn(article.titleEn);
    setTitleTa(article.titleTa);
    setContentEn(article.contentEn);
    setContentTa(article.contentTa);
    setSourceName(article.sourceName);
    setReviewStatus(article.reviewStatus);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (
      !titleEn.trim() ||
      !titleTa.trim() ||
      contentEn.trim().length < 10 ||
      contentTa.trim().length < 10
    ) {
      toast.error(t("common:validation.minLength", { count: 10 }));
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const ok = await addOrUpdateKnowledge({
      id: editing?.id ?? `know-${Date.now()}`,
      category,
      titleEn: titleEn.trim(),
      titleTa: titleTa.trim(),
      summaryEn: contentEn.trim().slice(0, 110),
      summaryTa: contentTa.trim().slice(0, 110),
      contentEn: contentEn.trim(),
      contentTa: contentTa.trim(),
      sourceName: sourceName.trim() || "TNAU / Expert Verified",
      reviewStatus,
      updatedAt: today,
      isDemo: editing ? editing.isDemo : false,
    });
    if (!ok) return;
    toast.success(t("common:toast.knowledgeSaved"));
    setModalOpen(false);
  };

  const setArticleStatus = async (
    article: KnowledgeArticle,
    nextStatus: KnowledgeReviewStatus,
  ) => {
    const ok = await addOrUpdateKnowledge({
      ...article,
      reviewStatus: nextStatus,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    if (ok) {
      toast.success(t("common:toast.knowledgeSaved"));
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return knowledgeArticles.filter((article) => {
      if (statusFilter !== "all" && article.reviewStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        article.titleEn.toLowerCase().includes(q) ||
        article.titleTa.includes(q)
      );
    });
  }, [knowledgeArticles, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DemoBanner className="flex-1" />
        <Button type="button" onClick={openAdd} className="min-h-[44px]">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t("admin:knowledge.addEntry")}
        </Button>
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t("common:actions.search")}
        hasActiveFilters={Boolean(search) || statusFilter !== "all"}
        onReset={() => {
          setSearch("");
          setStatusFilter("all");
        }}
        filters={[
          {
            id: "status",
            label: t("common:labels.status"),
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: "all", label: t("common:labels.allStatuses") },
              { value: "published", label: t("common:status.published") },
              { value: "under_review", label: t("common:status.under_review") },
              { value: "draft", label: t("common:status.draft") },
              { value: "archived", label: t("common:status.archived") },
            ],
          },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title={t("common:empty.noResultsTitle")}
          description={t("common:empty.noResultsBody")}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((article) => (
            <article
              key={article.id}
              className="flex flex-col justify-between space-y-4 rounded-xl border border-border bg-card p-5"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="secondary">
                    {t(`common:categories.${article.category}`)}
                  </Badge>
                  <StatusBadge status={article.reviewStatus} />
                </div>
                <h2 className="text-lg font-semibold text-foreground">
                  {uiLanguage === "ta" ? article.titleTa : article.titleEn}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {uiLanguage === "ta" ? article.contentTa : article.contentEn}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("common:labels.source")}: {article.sourceName}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[38px]"
                  onClick={() => openEdit(article)}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("common:actions.edit")}
                </Button>
                {article.reviewStatus !== "published" && (
                  <Button
                    type="button"
                    size="sm"
                    className="min-h-[38px]"
                    onClick={() => void setArticleStatus(article, "published")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("admin:knowledge.publish")}
                  </Button>
                )}
                {allowArchive && article.reviewStatus !== "archived" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-[38px]"
                    onClick={() => void setArticleStatus(article, "archived")}
                  >
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("admin:knowledge.archive")}
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("admin:knowledge.addEntry")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{t("common:labels.category")}</Label>
                <Select
                  value={category}
                  onValueChange={(v) => setCategory(v as KnowledgeCategory)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {t(`common:categories.${c}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>{t("common:labels.status")}</Label>
                <Select
                  value={reviewStatus}
                  onValueChange={(v) =>
                    setReviewStatus(v as KnowledgeReviewStatus)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">{t("common:status.draft")}</SelectItem>
                    <SelectItem value="under_review">
                      {t("common:status.under_review")}
                    </SelectItem>
                    <SelectItem value="published">
                      {t("common:status.published")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>{t("admin:knowledge.fields.titleTa")}</Label>
              <Input
                value={titleTa}
                onChange={(e) => setTitleTa(e.target.value)}
                className="font-tamil"
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin:knowledge.fields.titleEn")}</Label>
              <Input
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin:knowledge.fields.contentTa")}</Label>
              <Textarea
                rows={3}
                value={contentTa}
                onChange={(e) => setContentTa(e.target.value)}
                className="font-tamil"
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin:knowledge.fields.contentEn")}</Label>
              <Textarea
                rows={3}
                value={contentEn}
                onChange={(e) => setContentEn(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("common:labels.source")}</Label>
              <Input
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              {t("common:actions.cancel")}
            </Button>
            <Button onClick={() => void handleSave()}>{t("common:actions.save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
