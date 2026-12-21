"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { usePathname } from "@/i18n/navigation";
import { MAIN_CONTENT_ID } from "@/components/layout/skip-link";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Hiệu ứng "hiện dần khi cuộn" cho MỌI trang mà không phải sửa từng trang.
 *
 * Mỗi lần đổi trang, quét nội dung chính và gắn hiệu ứng cho phần tử nằm DƯỚI màn hình đầu tiên
 * (phần đang thấy thì giữ nguyên, nên không bao giờ nhấp nháy hay ẩn nội dung đã hiện):
 * - Tiêu đề section (h2): từng dòng chữ trượt lên từ sau mặt nạ.
 * - Danh sách / lưới thẻ: các thẻ lần lượt lướt vào (hàng ngang: từ phải sang; cột dọc: từ dưới lên).
 * - Ảnh lớn: mở dần như tấm rèm, ảnh thu nhẹ từ 1.15 về 1. Ảnh trong bố cục 2 cột lướt vào từ phía của nó.
 * - Ảnh nền tràn viền: parallax nhẹ theo cuộn.
 * - Con số thống kê: đếm lên.
 * - Khối còn lại (form, bảng, accordion...): mờ dần + trượt lên.
 *
 * Trang/khối muốn tự làm hiệu ứng riêng: gắn `data-motion-skip`. Chỉ định kiểu cụ thể:
 * `data-motion="up|left|right|zoom|stagger|parallax"`.
 * Người bật "giảm chuyển động" không có hiệu ứng nào.
 */

const SKIP =
  "[data-motion-skip],[data-horizontal-track],[hidden],[inert],[data-state=inactive],[role=dialog],header,.leaflet-container,[aria-hidden=true]";
const EASE = "expo.out";
const DONE = "motionDone";

type Kind = "up" | "left" | "right" | "zoom" | "stagger" | "parallax";

function isSkipped(el: Element) {
  return !!el.closest(SKIP);
}

function isVisible(el: Element) {
  return el.getClientRects().length > 0;
}

function mark(el: HTMLElement) {
  el.dataset[DONE] = "";
}

function isDone(el: Element) {
  return !!(el as HTMLElement).closest?.("[data-motion-done]");
}

/** Trạng thái ban đầu theo kiểu hiệu ứng */
function fromVars(kind: Kind, distance = 60): gsap.TweenVars {
  switch (kind) {
    case "left":
      return { autoAlpha: 0, x: -distance * 1.6 };
    case "right":
      return { autoAlpha: 0, x: distance * 1.6 };
    case "zoom":
      return { autoAlpha: 0, scale: 0.94 };
    default:
      return { autoAlpha: 0, y: distance };
  }
}

const SHOW: gsap.TweenVars = {
  autoAlpha: 1,
  x: 0,
  y: 0,
  scale: 1,
  duration: 1.1,
  ease: EASE,
  overwrite: true,
  // Trả lại style gốc: transform còn sót trên phần tử cha làm hỏng position: sticky
  clearProps: "transform,opacity,visibility",
};

/** Phần tử con có cùng hàng (bố cục ngang) không */
function isRow(items: Element[]) {
  if (items.length < 2) return false;
  const a = items[0]!.getBoundingClientRect();
  const b = items[1]!.getBoundingClientRect();
  return Math.abs(a.top - b.top) < 4 && b.left > a.left;
}

/** Chạy khi phần tử chạm 88% màn hình; nhảy qua (anchor) thì hiện ngay */
function onReach(trigger: Element, play: () => void) {
  ScrollTrigger.create({
    trigger,
    start: "top 88%",
    once: true,
    onEnter: play,
    onEnterBack: play,
    onLeave: play,
  });
}

function setup(root: HTMLElement) {
  const fold = window.innerHeight * 0.92;
  const below = (el: Element) => el.getBoundingClientRect().top > fold;
  const candidate = (el: Element): el is HTMLElement =>
    el instanceof HTMLElement && !isSkipped(el) && !isDone(el) && isVisible(el);

  // 1. Chỉ định tường minh
  root.querySelectorAll<HTMLElement>("[data-motion]").forEach((el) => {
    if (!candidate(el)) return;
    const kind = el.dataset.motion as Kind;
    mark(el);
    if (kind === "parallax") return parallax(el);
    if (kind === "stagger") return staggerChildren(el, below(el));
    if (!below(el)) return;
    gsap.set(el, fromVars(kind));
    onReach(el, () => gsap.to(el, SHOW));
  });

  // 2. Tiêu đề section: chữ trượt lên theo dòng
  root.querySelectorAll<HTMLElement>("h2").forEach((h) => {
    if (!candidate(h) || !below(h) || h.getBoundingClientRect().width < 40) return;
    mark(h);
    const split = SplitText.create(h, { type: "lines", mask: "lines", linesClass: "motion-line" });
    gsap.set(split.lines, { yPercent: 110 });
    // Đoạn mô tả ngay dưới tiêu đề hiện sau một nhịp
    const lead = h.nextElementSibling;
    const hasLead = lead instanceof HTMLElement && lead.tagName === "P" && candidate(lead);
    if (hasLead) {
      mark(lead);
      gsap.set(lead, { autoAlpha: 0, y: 24 });
    }
    onReach(h, () => {
      gsap.to(split.lines, {
        yPercent: 0,
        duration: 1.1,
        ease: EASE,
        stagger: 0.09,
        onComplete: () => split.revert(),
      });
      if (hasLead) gsap.to(lead, { ...SHOW, delay: 0.18 });
    });
  });

  // 3. Danh sách và lưới thẻ: lần lượt lướt vào
  root.querySelectorAll<HTMLElement>("ul, ol, dl, [class*='grid-cols']").forEach((list) => {
    if (!candidate(list)) return;
    // Bỏ qua dải tab/menu, dải cuộn ngang tự quản và danh sách chữ thuần (ít chiều cao)
    if (list.closest("[role=tablist],nav,[data-horizontal-track]")) return;
    const items = [...list.children].filter(candidate);
    if (items.length < 2 || list.getBoundingClientRect().height < 60) return;
    staggerChildren(list, below(list), items);
  });

  // 4. Ảnh lớn: rèm mở + thu nhỏ ảnh, hoặc lướt ngang trong bố cục 2 cột
  root.querySelectorAll<HTMLImageElement>("img").forEach((img) => {
    const frame = img.parentElement;
    if (!frame || !candidate(frame) || isDone(img)) return;
    const box = frame.getBoundingClientRect();
    if (box.width < 320 || box.height < 180) return;

    const fullBleed = box.width >= window.innerWidth * 0.9 && img.dataset.nimg === "fill";
    if (fullBleed) {
      mark(frame);
      return parallax(img);
    }
    if (!below(frame)) return;
    mark(frame);

    // Ảnh là một cột của lưới 2 cột: lướt vào từ phía nó đứng
    const column = frame.closest<HTMLElement>("[class*='grid-cols']>*");
    if (
      column &&
      !isDone(column) &&
      column.getBoundingClientRect().width < window.innerWidth * 0.75
    ) {
      const fromLeft = box.left + box.width / 2 < window.innerWidth / 2;
      gsap.set(frame, fromVars(fromLeft ? "left" : "right"));
      onReach(frame, () => gsap.to(frame, { ...SHOW, duration: 1.3 }));
      return;
    }

    gsap.set(frame, { clipPath: "inset(18% 6% 18% 6%)" });
    gsap.set(img, { scale: 1.18 });
    onReach(frame, () => {
      gsap.to(frame, {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 1.4,
        ease: "power4.out",
        clearProps: "clipPath",
      });
      gsap.to(img, { scale: 1, duration: 1.8, ease: EASE, clearProps: "transform" });
    });
  });

  // 5. Con số: đếm lên
  root.querySelectorAll<HTMLElement>("dd span:first-child, [data-count]").forEach((el) => {
    if (!candidate(el) || el.children.length > 0) return;
    countUp(el);
  });

  // 6. Khối còn lại trong section: form, bảng, accordion, đoạn văn...
  root.querySelectorAll<HTMLElement>("section > div > *, section > *").forEach((el) => {
    if (!candidate(el) || !below(el)) return;
    if (el.querySelector("[data-motion-done]")) return;
    if (getComputedStyle(el).position === "sticky") return;
    if (el.getBoundingClientRect().height < 24) return;
    mark(el);
    gsap.set(el, fromVars("up", 48));
    onReach(el, () => gsap.to(el, SHOW));
  });
}

function staggerChildren(list: HTMLElement, hide: boolean, children?: HTMLElement[]) {
  const items =
    children ?? ([...list.children].filter((c) => c instanceof HTMLElement) as HTMLElement[]);
  mark(list);
  if (!hide) return;
  const row = isRow(items);
  gsap.set(items, row ? { autoAlpha: 0, x: 90 } : { autoAlpha: 0, y: 56 });
  onReach(list, () =>
    gsap.to(items, { ...SHOW, stagger: row ? 0.09 : 0.07, duration: row ? 1.2 : 1.05 }),
  );
}

function parallax(img: HTMLElement) {
  mark(img);
  // Ảnh được phóng to 1.14 để trôi: khung phải cắt phần thừa, nếu không ảnh đè lên nội dung phía trên/dưới
  if (img.parentElement) gsap.set(img.parentElement, { overflow: "hidden" });
  gsap.fromTo(
    img,
    { yPercent: -6, scale: 1.14 },
    {
      yPercent: 6,
      scale: 1.14,
      ease: "none",
      scrollTrigger: {
        trigger: img.parentElement ?? img,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    },
  );
}

/** "626", "1.348", "10,5" → đếm từ 0, giữ nguyên kiểu dấu phân cách */
function countUp(el: HTMLElement) {
  const raw = el.textContent?.trim() ?? "";
  const m = raw.match(/^(~?)(\d{1,3}(?:([.,])\d{3})+|\d+(?:([.,])\d{1,2})?)$/);
  if (!m) return;
  const [, prefix, body, thousands, decimal] = m;
  const value = Number(
    thousands ? body!.split(thousands).join("") : decimal ? body!.replace(decimal, ".") : body,
  );
  if (!Number.isFinite(value) || value < 2) return;
  const decimals = decimal ? body!.split(decimal)[1]!.length : 0;
  const format = (n: number) => {
    let s = n.toFixed(decimals);
    if (decimal) s = s.replace(".", decimal);
    if (thousands) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
    return prefix + s;
  };
  mark(el);
  const state = { n: 0 };
  el.textContent = format(0);
  onReach(el, () =>
    gsap.to(state, {
      n: value,
      duration: 1.6,
      ease: "power3.out",
      onUpdate: () => (el.textContent = format(state.n)),
      onComplete: () => (el.textContent = raw),
    }),
  );
}

export function AutoMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.getElementById(MAIN_CONTENT_ID);
    if (!root) return;

    const ctx = gsap.context(() => {});
    const scan = () => {
      ctx.add(() => setup(root));
      ScrollTrigger.refresh();
    };
    // Chờ trang mới dựng xong; quét lại một lần cho nội dung tải sau (dữ liệu từ API, ảnh)
    const first = requestAnimationFrame(() => requestAnimationFrame(scan));
    const again = window.setTimeout(scan, 1200);

    return () => {
      cancelAnimationFrame(first);
      window.clearTimeout(again);
      ctx.revert();
      root.querySelectorAll<HTMLElement>("[data-motion-done]").forEach((el) => {
        delete el.dataset[DONE];
      });
    };
  }, [pathname]);

  return null;
}
