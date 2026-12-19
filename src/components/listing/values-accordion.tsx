"use client";

import { useState } from "react";
import Image from "next/image";
import { Accordion } from "radix-ui";
import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { listingImages } from "@/data/listing";
import { cn } from "@/lib/utils";
import { LEAD_FORM_ID } from "./lead-form";
import { sectionScroll } from "./constants";

const ITEMS = ["safe", "fast", "quality", "support", "afterSales"] as const;

/**
 * "Kết nối thông minh - Hành trình trọn vẹn": 5 lợi thế dạng accordion, ảnh bên phải đổi theo mục đang mở
 * (giống site gốc). Luôn có đúng 1 mục mở để ảnh không bị trống.
 */
export function ValuesAccordion({ id }: { id: string }) {
  const t = useTranslations("Listing.values");
  const [open, setOpen] = useState<string>(ITEMS[0]);
  const imageIndex = Math.max(0, ITEMS.indexOf(open as (typeof ITEMS)[number]));

  return (
    <section id={id} aria-labelledby="values-title" className={cn("py-14 md:py-20", sectionScroll)}>
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">
        <div className="mx-auto max-w-[1000px] text-center">
          <h2 id="values-title" className="heading-section">
            {t("title")}
          </h2>
          <p className="mt-4 text-lg text-muted">{t("body")}</p>
        </div>

        <div className="mt-10 grid gap-10 rounded-lg bg-surface p-6 md:p-16 lg:grid-cols-2">
          <Accordion.Root
            type="single"
            value={open}
            onValueChange={(v) => v && setOpen(v)}
            className="flex flex-col"
          >
            {ITEMS.map((k) => (
              <Accordion.Item key={k} value={k} className="border-b border-line last:border-b-0">
                <Accordion.Header>
                  <Accordion.Trigger className="group flex min-h-16 w-full items-center justify-between gap-4 py-5 text-left text-xl text-ink md:text-2xl">
                    {t(`items.${k}.title`)}
                    <ChevronRight
                      className="size-5 shrink-0 text-muted transition-transform duration-200 group-data-[state=open]:rotate-90"
                      aria-hidden
                    />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="overflow-hidden data-[state=closed]:animate-[collapse_200ms_ease-out] data-[state=open]:animate-[expand_200ms_ease-out]">
                  <p className="pb-6 text-base text-muted">{t(`items.${k}.body`)}</p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>

          <div className="flex flex-col items-center gap-8">
            <div className="relative aspect-[568/390] w-full overflow-hidden rounded-lg">
              {listingImages.values.map((src, i) => (
                <Image
                  key={src}
                  src={src}
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className={cn(
                    "object-cover transition-opacity duration-500 motion-reduce:transition-none",
                    i === imageIndex ? "opacity-100" : "opacity-0",
                  )}
                />
              ))}
            </div>
            <a href={`#${LEAD_FORM_ID}`} className={buttonVariants()}>
              {t("cta")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
