import { useTranslation } from "react-i18next";

import { Badge } from "@/components/ui/badge";
import type {
  KnowledgeReviewStatus,
  VerificationStatus,
} from "@/types/domain";
import { cn } from "@/utils/cn";

type AnyStatus =
  | VerificationStatus
  | KnowledgeReviewStatus
  | "active"
  | "inactive"
  | "open"
  | "in_review"
  | "answered";

const STATUS_STYLES: Record<AnyStatus, string> = {
  verified: "border-verified/25 bg-verified/10 text-verified",
  published: "border-verified/25 bg-verified/10 text-verified",
  active: "border-verified/25 bg-verified/10 text-verified",
  answered: "border-verified/25 bg-verified/10 text-verified",
  pending: "border-pending/30 bg-pending/12 text-pending",
  clarification_required: "border-pending/35 bg-pending/12 text-pending",
  under_review: "border-pending/30 bg-pending/12 text-pending",
  in_review: "border-pending/30 bg-pending/12 text-pending",
  open: "border-pending/30 bg-pending/12 text-pending",
  rejected: "border-rejected/30 bg-rejected/10 text-rejected",
  inactive: "border-border bg-muted text-muted-foreground",
  draft: "border-border bg-secondary text-muted-foreground",
  archived: "border-border bg-muted text-muted-foreground",
};

interface StatusBadgeProps {
  status: AnyStatus;
  className?: string;
}

/** Semantic status pill synchronized with VATTARAM verification colors. */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { t } = useTranslation("common");

  return (
    <Badge
      variant="outline"
      className={cn(
        "font-medium whitespace-nowrap",
        STATUS_STYLES[status],
        className,
      )}
    >
      {t(`status.${status}`)}
    </Badge>
  );
}
