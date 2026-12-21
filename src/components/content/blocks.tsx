import Image from "next/image";
import {
  ArrowRight,
  BatteryCharging,
  Building2,
  CalendarCheck,
  Car,
  CircleDollarSign,
  Clock,
  Factory,
  FileText,
  Gauge,
  Globe,
  Headphones,
  Home,
  Leaf,
  MapPin,
  Phone,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Truck,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Khối trình bày dùng trong MDX cho trang nội dung: thay đoạn văn dài bằng thẻ, con số và ảnh
 * (giống trang VinFast Energy của site gốc). Icon chọn theo tên chuỗi để viết được trong MDX.
 */
const icons = {
  battery: BatteryCharging,
  building: Building2,
  calendar: CalendarCheck,
  car: Car,
  money: CircleDollarSign,
  clock: Clock,
  factory: Factory,
  file: FileText,
  gauge: Gauge,
  globe: Globe,
  support: Headphones,
  home: Home,
  leaf: Leaf,
  map: MapPin,
  phone: Phone,
  plug: PlugZap,
  swap: RefreshCw,
  shield: ShieldCheck,
  sparkles: Sparkles,
  sun: Sun,
  truck: Truck,
  wrench: Wrench,
  zap: Zap,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

/** Lưới thẻ: 2, 3 hoặc 4 cột trên desktop */
export function Cards({ cols = 3, children }: { cols?: 2 | 3 | 4; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "mt-6 grid gap-4 sm:grid-cols-2",
        cols === 3 && "lg:grid-cols-3",
        cols === 4 && "lg:grid-cols-4",
      )}
    >
      {children}
    </div>
  );
}

/** Thẻ tính năng: ảnh (tuỳ chọn) hoặc icon, tiêu đề, 1 câu mô tả, link (tuỳ chọn) */
export function Card({
  title,
  icon,
  image,
  href,
  children,
}: {
  title: string;
  icon?: IconName;
  image?: string;
  href?: string;
  children?: React.ReactNode;
}) {
  const Icon = icon ? icons[icon] : undefined;
  const body = (
    <>
      {image && (
        <div className="relative -mx-6 -mt-6 mb-5 aspect-[16/10] overflow-hidden rounded-t-lg bg-surface">
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-[scale] duration-700 ease-(--ease-out-soft) group-hover/card:scale-[1.05]"
          />
        </div>
      )}
      {Icon && !image && (
        <span className="mb-5 inline-flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand transition-colors group-hover/card:bg-brand group-hover/card:text-white">
          <Icon aria-hidden className="size-6" strokeWidth={1.5} />
        </span>
      )}
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {children && (
        <div className="mt-2 text-[0.9375rem] leading-relaxed text-muted [&_p]:mt-0">
          {children}
        </div>
      )}
      {href && (
        <ArrowRight
          aria-hidden
          className="mt-4 size-5 text-brand transition-transform group-hover/card:translate-x-1"
        />
      )}
    </>
  );
  const cls =
    "group/card flex flex-col overflow-hidden rounded-lg border border-line bg-white p-6 transition-[box-shadow,border-color,translate] duration-300 hover:-translate-y-0.5 hover:border-transparent hover:shadow-[0_16px_40px_-20px_rgba(0,0,0,0.25)]";
  if (!href) return <div className={cls}>{body}</div>;
  return href.startsWith("/") ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <a href={href} className={cls}>
      {body}
    </a>
  );
}

/** Dải con số nổi bật */
export function Stats({ children }: { children: React.ReactNode }) {
  return (
    <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
      {children}
    </dl>
  );
}

export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col-reverse gap-1 bg-white p-5 md:p-6">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-2xl font-semibold tracking-[-0.02em] text-ink md:text-3xl">{value}</dd>
    </div>
  );
}

/** Ảnh + chữ 2 cột. `reverse` đặt ảnh bên phải. */
export function Split({
  image,
  alt = "",
  reverse,
  contain,
  children,
}: {
  image: string;
  alt?: string;
  reverse?: boolean;
  /** Ảnh sản phẩm nền trắng: hiện trọn ảnh thay vì cắt */
  contain?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-6 grid items-center gap-8 md:grid-cols-2 md:gap-12">
      <div
        className={cn(
          "relative aspect-[4/3] overflow-hidden rounded-lg bg-surface",
          reverse && "md:order-2",
        )}
      >
        <Image
          src={image}
          alt={alt}
          fill
          sizes="(min-width: 768px) 50vw, 100vw"
          className={contain ? "object-contain p-6" : "object-cover"}
        />
      </div>
      <div className="[&>p:first-child]:mt-0">{children}</div>
    </div>
  );
}

/** Dải kêu gọi hành động cuối section */
export function Cta({ title, href, label }: { title: string; href: string; label: string }) {
  const btn =
    "inline-flex h-12 shrink-0 items-center justify-center rounded-sm bg-white px-6 font-medium text-ink transition-colors hover:bg-white/85";
  return (
    <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-lg bg-navy p-6 text-white md:flex-row md:items-center md:p-8">
      <p className="text-xl font-light md:text-2xl">{title}</p>
      {href.startsWith("/") ? (
        <Link href={href} className={btn}>
          {label}
        </Link>
      ) : (
        <a href={href} className={btn}>
          {label}
        </a>
      )}
    </div>
  );
}
