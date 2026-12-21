import type { Metadata } from "next";
import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { ArrowRight, Calculator, ClipboardList, PhoneCall, ShieldCheck } from "lucide-react";
import { LoanAppraisalForm } from "@/components/loan/loan-appraisal-form";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLoanConfig, getModels, getProvinces } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const COPY = {
  title: { vi: "Thẩm định vay", en: "Loan pre-approval" },
  lead: {
    vi: "Biết trước khả năng vay mua xe chỉ sau một cuộc gọi – miễn phí, không ràng buộc.",
    en: "Know your borrowing power after one call – free and no obligation.",
  },
  stepsTitle: { vi: "Chỉ 3 bước", en: "Just 3 steps" },
  formTitle: { vi: "Gửi thông tin", en: "Your details" },
  estimate: { vi: "Dự toán trả góp", en: "Loan estimate" },
  estimateBody: {
    vi: "Muốn xem trước số tiền trả hằng tháng?",
    en: "Want to preview your monthly payment?",
  },
} as const;

const STEPS = [
  {
    icon: ClipboardList,
    title: { vi: "Gửi thông tin", en: "Send details" },
    body: { vi: "Điền form trong 1 phút.", en: "Fill in the form in 1 minute." },
  },
  {
    icon: PhoneCall,
    title: { vi: "Tư vấn", en: "Consultation" },
    body: {
      vi: "Chuyên viên gọi lại trong 24 giờ làm việc.",
      en: "A specialist calls back within 24 business hours.",
    },
  },
  {
    icon: ShieldCheck,
    title: { vi: "Nhận kết quả", en: "Get the result" },
    body: {
      vi: "Biết hạn mức và lãi suất dự kiến từ ngân hàng đối tác.",
      en: "Learn your limit and expected rate from partner banks.",
    },
  },
];

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/tham-dinh-vay">): Promise<Metadata> {
  const l = (await params).locale as AppLocale;
  return { title: COPY.title[l], description: COPY.lead[l] };
}

export default async function Page({ params }: PageProps<"/[locale]/tham-dinh-vay">) {
  const locale = (await params).locale as AppLocale;
  setRequestLocale(locale);
  const vehicles = [
    ...(await getModels({ type: "car" })),
    ...(await getModels({ type: "scooter" })),
  ];
  const models = vehicles.map((m) => ({ value: m.slug, label: m.name }));
  const provinces = getProvinces().map((p) => ({ value: p.code, label: p.name }));
  const { terms } = await getLoanConfig();

  return (
    <main className="flex-1 bg-white">
      <section className="relative isolate flex min-h-[18rem] items-end overflow-hidden md:min-h-[24rem]">
        <Image
          src="/images/vinfast/lead-form-bg-tall.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <div className="mx-auto w-full max-w-7xl px-4 pt-24 pb-10 md:pb-14">
          <h1 className="text-4xl leading-tight font-light text-white md:text-6xl">
            {COPY.title[locale]}
          </h1>
          <p className="mt-3 max-w-xl text-lg text-white/90">{COPY.lead[locale]}</p>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 md:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h2 className="text-2xl font-light text-ink md:text-3xl">{COPY.stepsTitle[locale]}</h2>
          <ol className="mt-6 space-y-6">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <li key={title.vi} className="flex gap-4">
                <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-brand-50 text-brand">
                  <Icon className="size-6" strokeWidth={1.5} aria-hidden />
                  <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-brand text-[11px] font-semibold text-white">
                    {i + 1}
                  </span>
                </span>
                <div>
                  <h3 className="font-medium text-ink">{title[locale]}</h3>
                  <p className="mt-1 text-sm text-body">{body[locale]}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex items-center gap-4 rounded-lg bg-surface p-5">
            <Calculator className="size-8 shrink-0 text-brand" strokeWidth={1.5} aria-hidden />
            <div className="flex-1">
              <p className="text-sm text-body">{COPY.estimateBody[locale]}</p>
              <Link
                href="/du-toan/tra-gop"
                className={cn(buttonVariants({ variant: "link" }), "mt-1 text-brand")}
              >
                {COPY.estimate[locale]}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>

        <div>
          <h2 className="sr-only">{COPY.formTitle[locale]}</h2>
          <LoanAppraisalForm models={models} provinces={provinces} terms={terms} />
        </div>
      </section>
    </main>
  );
}
