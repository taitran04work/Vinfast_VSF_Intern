import type { Metadata } from "next";
import { StyleguideDemo } from "./demo";
import { ViewerDemo } from "./viewer-demo";

export const metadata: Metadata = {
  title: "Styleguide — VinFast Web Clone",
  robots: { index: false, follow: false },
};

const colors = [
  ["brand", "#1464F4"],
  ["brand-hover", "#0F52CC"],
  ["brand-50", "#EAF1FE"],
  ["navy", "#1F2F48"],
  ["ink", "#0B0B0B"],
  ["body", "#3C3C3C"],
  ["muted", "#727272"],
  ["subtle", "#8A8A8A"],
  ["line", "#E6E6E6"],
  ["surface", "#F5F5F5"],
  ["danger", "#DC3545"],
  ["success", "#16A34A"],
] as const;

/** Trang nội bộ để team xem token + component (T-02). Không đưa vào sitemap. */
export default function StyleguidePage() {
  return (
    <main className="container-site space-y-16 py-12">
      <header>
        <p className="text-sm text-muted">T-02 · Design system</p>
        <h1 className="heading-section">Styleguide</h1>
      </header>

      <section className="space-y-4">
        <h2 className="text-title">Màu</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {colors.map(([name, hex]) => (
            <div key={name} className="overflow-hidden rounded-sm border border-line">
              <div className="h-16" style={{ background: hex }} />
              <div className="p-2 text-xs">
                <div className="font-semibold text-ink">{name}</div>
                <div className="text-muted">{hex}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-title">Chữ</h2>
        <p className="text-hero">VF 8 · text-hero 48/400</p>
        <p className="heading-section">Sẵn sàng cho mọi hành trình · heading-section</p>
        <p className="text-title">635km/lần sạc · text-title 30/500</p>
        <p className="text-lead">Chuẩn D-SUV mới dành cho gia đình Việt · text-lead 20</p>
        <p>Chữ thân 16/24 màu body. Quãng đường di chuyển được tính theo NEDC.</p>
        <p className="text-sm text-muted">Chú thích 14px màu muted.</p>
      </section>

      <section className="space-y-4" id="viewer-3d">
        <h2 className="text-title">VehicleViewer 3D (T-12)</h2>
        <ViewerDemo />
      </section>

      <StyleguideDemo />
    </main>
  );
}
