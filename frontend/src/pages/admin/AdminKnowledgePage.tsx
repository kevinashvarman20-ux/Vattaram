import { useTranslation } from "react-i18next";

import { PageHeader } from "@/components/common/PageHeader";
import { KnowledgeManagerPanel } from "@/components/dashboard/KnowledgeManagerPanel";

export function AdminKnowledgePage() {
  const { t } = useTranslation("admin");

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("knowledge.title")}
        description={t("knowledge.subtitle")}
      />
      <KnowledgeManagerPanel allowArchive />
    </div>
  );
}
