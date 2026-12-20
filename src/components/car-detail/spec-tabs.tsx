"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface SpecTable {
  key: string;
  label: string;
  rows: { label: string; values: string[] }[];
}

/**
 * Bảng thông số 3 tab (SPEC F-12 mục 5): Kích thước / Pin & Sạc / Công nghệ trang bị.
 * Mỗi phiên bản một cột; xe chỉ có một bảng chung thì không hiện hàng tiêu đề cột.
 */
export function SpecTabs({ columns, tables }: { columns: string[]; tables: SpecTable[] }) {
  if (tables.length === 0) return null;
  const multi = columns.length > 1;

  return (
    <Tabs defaultValue={tables[0]!.key}>
      {/* Một bảng (xe chỉ có thông số tổng quan): không cần thanh tab */}
      <TabsList
        className={cn("[scrollbar-width:none] overflow-x-auto", tables.length === 1 && "hidden")}
      >
        {tables.map((g) => (
          <TabsTrigger key={g.key} value={g.key} className="whitespace-nowrap">
            {g.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tables.map((g) => (
        <TabsContent key={g.key} value={g.key}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-left">
              <caption className="sr-only">{g.label}</caption>
              {multi && (
                <thead>
                  <tr className="border-b border-line">
                    <td className="py-3 pr-4" />
                    {columns.map((c) => (
                      <th key={c} scope="col" className="py-3 pr-4 text-sm font-semibold text-ink">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.label} className="border-b border-line">
                    <th
                      scope="row"
                      className={cn(
                        "py-4 pr-4 align-top text-sm font-normal text-muted",
                        multi ? "w-1/3" : "w-1/2",
                      )}
                    >
                      {r.label}
                    </th>
                    {r.values.map((v, i) => (
                      <td key={i} className="py-4 pr-4 align-top text-base text-ink">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
