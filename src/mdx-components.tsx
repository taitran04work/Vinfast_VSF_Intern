import type { MDXComponents } from "mdx/types";
import { Children, isValidElement } from "react";
import { Link } from "@/i18n/navigation";
import { Card, Cards, Cta, Split, Stat, Stats } from "@/components/content/blocks";
import { Collapse, Note } from "@/components/content/collapse";
import { SectionHeading } from "@/components/content/section-heading";
import { NetworkMap } from "@/components/locations/network-map";
import { slugify } from "@/lib/slug";

/** Lấy chữ thuần của tiêu đề để tạo id; trùng cách src/lib/content.ts dựng mục lục */
function textOf(node: React.ReactNode): string {
  return Children.toArray(node)
    .map((c) =>
      typeof c === "string" || typeof c === "number"
        ? String(c)
        : isValidElement<{ children?: React.ReactNode }>(c)
          ? textOf(c.props.children)
          : "",
    )
    .join("");
}

/** Kiểu chữ cho mọi file .mdx (bắt buộc với @next/mdx + App Router) */
const components: MDXComponents = {
  h2: ({ children }) => <SectionHeading id={slugify(textOf(children))}>{children}</SectionHeading>,
  h3: ({ children }) => <h3 className="mt-8 mb-3 text-lg font-semibold text-ink">{children}</h3>,
  p: ({ children }) => (
    <p className="mt-4 max-w-[760px] text-[1.0625rem] leading-relaxed text-body first:mt-0">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 leading-relaxed text-body marker:text-muted">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mt-4 flex list-decimal flex-col gap-2 pl-5 leading-relaxed text-body marker:text-muted">
      {children}
    </ol>
  ),
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href} className="text-brand underline-offset-4 hover:underline">
        {children}
      </Link>
    ) : (
      <a
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
        className="text-brand underline-offset-4 hover:underline"
      >
        {children}
      </a>
    ),
  table: ({ children }) => (
    <div className="mt-6 overflow-x-auto rounded-lg border border-line">
      <table className="w-full min-w-[480px] border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-line bg-surface-2 px-5 py-4 text-xs font-semibold tracking-wider text-ink uppercase">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-line px-5 py-4 align-top text-body [tr:last-child>&]:border-b-0">
      {children}
    </td>
  ),
  Collapse,
  Note,
  Cards,
  Card,
  Stats,
  Stat,
  Split,
  Cta,
  NetworkMap,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
