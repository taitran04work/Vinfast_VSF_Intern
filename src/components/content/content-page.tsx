import Image from "next/image";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { SectionNav } from "@/components/car-detail/section-nav";
import { Link } from "@/i18n/navigation";
import type { ContentMeta, TocItem } from "@/lib/content";
import { cn } from "@/lib/utils";
import { HashOpener } from "./hash-opener";
import { SUPPORT_ID, SupportInfo } from "./support-info";

type Props = { Content: React.ComponentType; meta: ContentMeta; toc: TocItem[] };

/** Link hành động: tel:/mailto:/http dùng thẻ a thường, đường dẫn nội bộ dùng Link có locale */
function ActionLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      className={className}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {children}
    </a>
  );
}

/**
 * Template trang nội dung (SPEC F-28), bố cục kiểu trang VinFast Energy: hero ảnh tràn viền với tiêu đề
 * và nút đè lên ảnh, thanh mục dính dưới header, nội dung gọn ở giữa, khối "Thông tin hỗ trợ" cuối trang.
 * layout "legal": danh sách điều khoản thu gọn, mở theo #id.
 */
export function ContentPage({ Content, meta, toc }: Props) {
  const t = useTranslations("Content");

  if (meta.layout === "legal") {
    return (
      <main className="bg-linear-to-b from-surface to-white to-60%">
        <HashOpener />
        <header className="mx-auto max-w-[960px] px-4 pt-14 pb-10 text-center md:pt-20">
          <h1 className="text-[2rem] leading-tight font-light text-ink md:text-[2.75rem]">
            {meta.title}
          </h1>
          {meta.lead && <p className="mx-auto mt-4 max-w-[640px] text-body">{meta.lead}</p>}
        </header>
        <div className="mx-auto flex max-w-[1100px] flex-col gap-2 px-4 pb-20 md:px-8">
          <Content />
        </div>
      </main>
    );
  }

  const navItems = [...toc, { id: SUPPORT_ID, title: t("support.title") }].map((i) => ({
    id: i.id,
    label: i.title,
  }));

  return (
    <main>
      <HashOpener />
      <ContentHero meta={meta} />
      {navItems.length > 2 && <SectionNav label={t("toc")} items={navItems} />}

      <div className="mx-auto w-full max-w-[1120px] px-4 py-14 md:px-8 md:py-20">
        <article className="content-body">
          <Content />
        </article>
      </div>
      <SupportInfo />
    </main>
  );
}

function ContentHero({ meta }: { meta: ContentMeta }) {
  const actions = meta.actions ?? [];

  if (!meta.banner) {
    return (
      <header className="bg-linear-to-b from-surface to-white px-4 pt-16 pb-12 text-center md:pt-24">
        <h1 className="text-[2.25rem] leading-tight font-light text-ink md:text-[3.25rem]">
          {meta.title}
        </h1>
        {meta.lead && <p className="mx-auto mt-4 max-w-[680px] text-lg text-body">{meta.lead}</p>}
        {actions.length > 0 && (
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {actions.map((a, i) => (
              <ActionLink
                key={a.href}
                href={a.href}
                className={buttonVariants({ variant: i === 0 ? "primary" : "outline" })}
              >
                {a.label}
              </ActionLink>
            ))}
          </div>
        )}
      </header>
    );
  }

  return (
    <header
      data-motion-skip
      className="relative isolate flex min-h-[520px] items-end overflow-hidden bg-ink md:min-h-[calc(88svh-var(--spacing-header))]"
    >
      <Image
        src={meta.banner.src}
        alt={meta.banner.alt}
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover motion-safe:animate-[hero-zoom_1.8s_var(--ease-out-soft)_both]"
      />
      {/* Lớp tối phía dưới để chữ trắng luôn đọc được trên mọi ảnh */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-black/35 to-black/5"
      />
      <div className="mx-auto w-full max-w-[1280px] px-4 pt-24 pb-12 md:px-8 md:pb-16">
        <h1 className="max-w-[860px] text-[2.25rem] leading-[1.1] font-light tracking-[-0.02em] text-white motion-safe:animate-[rise-in_0.9s_var(--ease-out-soft)_both] md:text-[3.75rem]">
          {meta.title}
        </h1>
        {meta.lead && (
          <p className="mt-4 max-w-[640px] text-base text-white/85 motion-safe:animate-[rise-in_0.9s_var(--ease-out-soft)_120ms_both] md:text-lg">
            {meta.lead}
          </p>
        )}
        {actions.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-3 motion-safe:animate-[rise-in_0.9s_var(--ease-out-soft)_220ms_both]">
            {actions.map((a, i) => (
              <ActionLink
                key={a.href}
                href={a.href}
                className={cn(
                  buttonVariants({ variant: i === 0 ? "primary" : "light" }),
                  i > 0 &&
                    "bg-white/10 text-white ring-1 ring-white/60 backdrop-blur hover:bg-white/20",
                )}
              >
                {a.label}
              </ActionLink>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
