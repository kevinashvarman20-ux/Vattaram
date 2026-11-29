import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { SearchFilterBar } from "@/components/common/SearchFilterBar";
import { StatusBadge } from "@/components/common/StatusBadge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import type { Product, ProductCategory } from "@/types/domain";

export function AdminProductsPage() {
  const { t } = useTranslation(["admin", "common"]);
  const { products, regionalNames, addProduct, updateProduct, deleteProduct } =
    useAppSettings();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const [code, setCode] = useState("");
  const [nameTa, setNameTa] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [category, setCategory] = useState<ProductCategory>("oilseed_crop");
  const [descEn, setDescEn] = useState("");
  const [descTa, setDescTa] = useState("");

  const openAdd = () => {
    setEditing(null);
    setCode(`AGR-NEW-00${products.length + 1}`);
    setNameTa("");
    setNameEn("");
    setCategory("oilseed_crop");
    setDescEn("");
    setDescTa("");
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setCode(p.code);
    setNameTa(p.standardNameTa);
    setNameEn(p.standardNameEn);
    setCategory(p.category);
    setDescEn(p.descriptionEn);
    setDescTa(p.descriptionTa);
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!nameTa.trim() || !nameEn.trim()) {
      toast.error(t("common:validation.required"));
      return;
    }
    if (editing) {
      const ok = await updateProduct(editing.id, {
        code,
        standardNameTa: nameTa.trim(),
        standardNameEn: nameEn.trim(),
        category,
        descriptionEn: descEn.trim(),
        descriptionTa: descTa.trim(),
      });
      if (!ok) return;
      toast.success(t("common:toast.productUpdated"));
    } else {
      const ok = await addProduct({
        code,
        standardNameTa: nameTa.trim(),
        standardNameEn: nameEn.trim(),
        category,
        descriptionEn: descEn.trim() || nameEn.trim(),
        descriptionTa: descTa.trim() || nameTa.trim(),
        isActive: true,
      });
      if (!ok) return;
      toast.success(t("common:toast.productAdded"));
    }
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.standardNameEn.toLowerCase().includes(q) ||
        p.standardNameTa.includes(q) ||
        p.code.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin:products.title")}
        description={t("admin:products.subtitle")}
        actions={
          <Button type="button" onClick={openAdd} className="min-h-[44px]">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("admin:products.addProduct")}
          </Button>
        }
      />

      <DemoBanner />

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t("common:actions.search")}
        hasActiveFilters={Boolean(search) || categoryFilter !== "all"}
        onReset={() => {
          setSearch("");
          setCategoryFilter("all");
        }}
        filters={[
          {
            id: "category",
            label: t("common:labels.category"),
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: [
              { value: "all", label: t("common:categories.all") },
              { value: "oilseed_crop", label: t("common:categories.oilseed_crop") },
              { value: "cereal_crop", label: t("common:categories.cereal_crop") },
              { value: "fruit_crop", label: t("common:categories.fruit_crop") },
              { value: "spice_crop", label: t("common:categories.spice_crop") },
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
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin:products.columns.id")}</TableHead>
                <TableHead>{t("admin:products.columns.tamil")}</TableHead>
                <TableHead>{t("admin:products.columns.english")}</TableHead>
                <TableHead>{t("admin:products.columns.category")}</TableHead>
                <TableHead>{t("admin:products.columns.vocabCount")}</TableHead>
                <TableHead>{t("admin:products.columns.status")}</TableHead>
                <TableHead className="text-right">
                  {t("admin:products.columns.actions")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((product) => {
                const count = regionalNames.filter(
                  (rn) => rn.productId === product.id,
                ).length;
                return (
                  <TableRow key={product.id}>
                    <TableCell className="font-mono text-xs">{product.code}</TableCell>
                    <TableCell className="font-tamil font-medium">
                      {product.standardNameTa}
                    </TableCell>
                    <TableCell>{product.standardNameEn}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {t(`common:categories.${product.category}`)}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{count}</TableCell>
                    <TableCell>
                      <StatusBadge status={product.isActive ? "active" : "inactive"} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(product)}
                          aria-label={t("common:actions.edit")}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(product)}
                          aria-label={t("common:actions.delete")}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t("admin:products.editProduct")
                : t("admin:products.addProduct")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{t("admin:products.columns.id")}</Label>
                <Input value={code} onChange={(e) => setCode(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>{t("admin:products.columns.category")}</Label>
                <Select
                  value={category}
                  onValueChange={(v) => setCategory(v as ProductCategory)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="oilseed_crop">
                      {t("common:categories.oilseed_crop")}
                    </SelectItem>
                    <SelectItem value="cereal_crop">
                      {t("common:categories.cereal_crop")}
                    </SelectItem>
                    <SelectItem value="fruit_crop">
                      {t("common:categories.fruit_crop")}
                    </SelectItem>
                    <SelectItem value="spice_crop">
                      {t("common:categories.spice_crop")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{t("admin:products.columns.tamil")}</Label>
                <Input
                  value={nameTa}
                  onChange={(e) => setNameTa(e.target.value)}
                  className="font-tamil"
                />
              </div>
              <div className="space-y-1">
                <Label>{t("admin:products.columns.english")}</Label>
                <Input
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>{t("common:labels.description")} (EN)</Label>
              <Textarea
                rows={2}
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("common:labels.description")} (TA)</Label>
              <Textarea
                rows={2}
                value={descTa}
                onChange={(e) => setDescTa(e.target.value)}
                className="font-tamil"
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t("admin:products.deleteTitle")}
        description={t("admin:products.deleteBody", {
          name: deleteTarget?.standardNameEn ?? "",
        })}
        destructive
        onConfirm={() => {
          if (deleteTarget) {
            void deleteProduct(deleteTarget.id).then((ok) => {
              if (ok) toast.success(t("common:toast.productDeleted"));
            });
          }
        }}
      />
    </div>
  );
}
