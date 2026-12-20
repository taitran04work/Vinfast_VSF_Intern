import { ViewTransition } from "react";

/**
 * Chuyển trang mượt: template được tạo mới mỗi lần đổi trang, nên nội dung trang cũ mờ đi và trang
 * mới trượt nhẹ lên (React ViewTransition + View Transitions API của trình duyệt, xem
 * node_modules/next/dist/docs/app/guides/view-transitions.md). Header đứng yên (globals.css).
 * Trình duyệt không hỗ trợ: đổi trang tức thì như cũ.
 */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {children}
    </ViewTransition>
  );
}
