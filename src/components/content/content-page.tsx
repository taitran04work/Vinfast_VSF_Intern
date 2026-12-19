import Image from "next/image";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { ContentMeta, TocItem } from "@/lib/content";
import { cn } from "@/lib/utils";
import { ContentToc } from "./content-toc";
import { HashOpener } from "./hash-opener";
import { SUPPORT_ID, SupportInfo } from "./support-info";

type Props = { Content: React.ComponentType; meta: ContentMeta; toc: TocItem[] };

/**
 * Template trang nội dung (SPEC F-28), theo trang "Chính sách bảo hành" của site gốc:
 * tiêu đề + đoạn dẫn + nút, banner rộng, mục lục dính bên trái, bài viết, khối "Thông tin hỗ trợ".
 * layout "legal": theo trang "Điều khoản, Pháp lý": danh sách điều khoản thu gọn, mở theo #id.
 */
export function ContentPage({ Content, meta, toc }: Props) {
  const t = useTranslations("Content");

  if (meta.layout === "legal") {
    return (
      <main className="bg-linear-to-b from-surface to-white to-60%">
        <HashOpener />
        <header className="mx-auto max-w-[960px] px-4 pt-12 pb-8 text-center md:pt-16">
          <h1 className="text-[2rem] leading-tight font-light text-ink md:text-[2.5rem]">
            {meta.title}
          </h1>
          {meta.lead && <p className="mt-3 text-body">{meta.lead}</p>}
        </header>
        <div className="mx-auto flex max-w-[1400px] flex-col gap-1 px-4 pb-16 md:px-8">
          <Content />
        </div>
      </main>
    );
  }

  return (
    <main>
      <HashOpener />
      <header className="mx-auto max-w-[960px] px-4 pt-12 text-center md:pt-16">
        <h1 className="text-[2rem] leading-tight font-light text-ink md:text-[2.75rem]">
          {meta.title}
        </h1>
        {meta.lead && <p className="mt-4 leading-relaxed text-body">{meta.lead}</p>}
        {meta.actions?.length ? (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {meta.actions.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className={cn(
                  buttonVariants({ variant: "outline", size: "md" }),
                  "text-xs tracking-wider uppercase",
                )}
              >
                {a.label}
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      {meta.banner && (
        <div className="relative mt-10 aspect-[16/9] w-full md:aspect-[12/5]">
          <Image
            src={meta.banner.src}
            alt={meta.banner.alt}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </div>
      )}

      <div className="mx-auto max-w-[1280px] px-4 py-12 md:px-8 md:py-20 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14">
        <ContentToc
          items={[...toc, { id: SUPPORT_ID, title: t("support.title") }]}
          actions={meta.actions}
        />
        <div>
          <article>
            <Content />
          </article>
          <SupportInfo />
        </div>
      </div>
    </main>
  );
}
