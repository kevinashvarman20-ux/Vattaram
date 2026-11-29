import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { z } from "zod";

import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ContactPage() {
  const { t } = useTranslation(["public", "common"]);

  const schema = z.object({
    name: z.string().trim().min(2, t("common:validation.minLength", { count: 2 })),
    emailOrPhone: z.string().trim().min(3, t("common:validation.required")),
    topic: z.string().trim().min(2, t("common:validation.required")),
    message: z.string().trim().min(10, t("common:validation.minLength", { count: 10 })),
  });

  type ContactValues = z.infer<typeof schema>;

  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactValues>({
    resolver: zodResolver(schema),
  });

  const faqs = t("public:contact.faqs", { returnObjects: true }) as Array<{
    q: string;
    a: string;
  }>;

  const onSubmit = () => {
    toast.success(t("public:contact.sentSuccess"));
    reset();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <PageHeader
        eyebrow={t("public:contact.eyebrow")}
        title={t("public:contact.title")}
        description={t("public:contact.subtitle")}
      />

      <div className="grid gap-10 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4 rounded-2xl border border-border bg-card p-6 lg:col-span-6"
          noValidate
        >
          <h2 className="text-lg font-semibold text-foreground">
            {t("public:contact.formTitle")}
          </h2>

          <div className="space-y-1.5">
            <Label htmlFor="contact-name">{t("public:contact.name")}</Label>
            <Input id="contact-name" className="min-h-[44px]" {...register("name")} />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-info">{t("public:contact.emailOrPhone")}</Label>
            <Input
              id="contact-info"
              className="min-h-[44px]"
              {...register("emailOrPhone")}
            />
            {errors.emailOrPhone && (
              <p className="text-xs text-destructive">
                {errors.emailOrPhone.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-topic">{t("public:contact.topic")}</Label>
            <Input id="contact-topic" className="min-h-[44px]" {...register("topic")} />
            {errors.topic && (
              <p className="text-xs text-destructive">{errors.topic.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-message">{t("public:contact.message")}</Label>
            <Textarea id="contact-message" rows={4} {...register("message")} />
            {errors.message && (
              <p className="text-xs text-destructive">{errors.message.message}</p>
            )}
          </div>

          <Button type="submit" className="min-h-[44px]">
            {t("public:contact.submit")}
          </Button>
        </form>

        <div className="space-y-4 lg:col-span-6">
          <h2 className="text-lg font-semibold text-foreground">
            {t("public:contact.helpTitle")}
          </h2>
          <div className="space-y-4">
            {faqs.map((faq) => (
              <div
                key={faq.q}
                className="space-y-1.5 rounded-xl border border-border bg-card p-5"
              >
                <h3 className="text-sm font-semibold text-foreground">{faq.q}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
