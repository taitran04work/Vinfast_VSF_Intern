"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { CheckboxField, RadioCard, RadioGroup, Switch } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Stepper } from "@/components/ui/stepper";
import { SwatchGroup } from "@/components/ui/swatch";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/toast";

const colors = [
  { value: "infinity-blanc", name: "Infinity Blanc", color: "#F2F2F0" },
  { value: "jet-black", name: "Jet Black", color: "#111111" },
  { value: "crimson-red", name: "Crimson Red", color: "#B3121D" },
  { value: "ivy-green", name: "Ivy Green", color: "#2F4A3A" },
];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-title">{title}</h2>
      {children}
    </section>
  );
}

export function StyleguideDemo() {
  const [color, setColor] = useState(colors[0].value);
  const [step, setStep] = useState(0);
  const [promo, setPromo] = useState(false);

  return (
    <>
      <Block title="Button">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Đặt cọc ngay</Button>
          <Button variant="outline">Đăng ký lái thử</Button>
          <Button variant="secondary">Xem chi tiết</Button>
          <Button variant="dark">Khám phá ngay</Button>
          <Button variant="link">
            <Download /> Tải Brochure
          </Button>
          <Button loading>Đang xử lý</Button>
          <Button disabled>Bước tiếp theo</Button>
          <Button size="sm">Nhỏ</Button>
        </div>
      </Block>

      <Block title="Form">
        <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
          <Field label="Họ và tên" htmlFor="sg-name" required>
            <Input id="sg-name" placeholder="Nhập họ và tên" />
          </Field>
          <Field
            label="Số điện thoại"
            htmlFor="sg-phone"
            required
            error="Số điện thoại tối thiểu 10 chữ số"
          >
            <Input id="sg-phone" aria-invalid defaultValue="0912" />
          </Field>
          <Field label="Tỉnh thành" htmlFor="sg-city" required>
            <NativeSelect id="sg-city" placeholder="Chọn tỉnh thành">
              <option>Hà Nội</option>
              <option>Hồ Chí Minh</option>
            </NativeSelect>
          </Field>
          <Field label="Mã ưu đãi" htmlFor="sg-voucher" hint="Nhập mã E-voucher nếu có">
            <Input id="sg-voucher" placeholder="Nhập mã E-voucher..." />
          </Field>
          <Field label="Ghi chú" htmlFor="sg-note" className="sm:col-span-2">
            <Textarea id="sg-note" placeholder="Ghi yêu cầu của Quý khách tại đây" />
          </Field>
          <div className="sm:col-span-2">
            <CheckboxField
              id="sg-terms"
              label="Tôi đồng ý cho phép xử lý dữ liệu cá nhân theo Chính sách Bảo vệ Dữ liệu cá nhân."
            />
          </div>
          <div className="flex items-center justify-between rounded-sm border border-line p-4 sm:col-span-2">
            <div>
              <div className="font-medium text-ink">Chương trình ưu đãi</div>
              <div className="text-xs text-muted">Chọn chính sách ưu đãi từ các chương trình</div>
            </div>
            <Switch checked={promo} onCheckedChange={setPromo} aria-label="Chương trình ưu đãi" />
          </div>
        </div>
      </Block>

      <Block title="Radio card · chọn phiên bản">
        <RadioGroup defaultValue="plus" className="max-w-md">
          <RadioCard value="plus">
            <div className="font-medium text-ink">VF 8 Plus</div>
            <div className="text-sm text-muted">Chỉ từ 1.079.000.000 VNĐ</div>
          </RadioCard>
          <RadioCard value="eco">
            <div className="font-medium text-ink">VF 8 Eco</div>
            <div className="text-sm text-muted">Chỉ từ 898.000.000 VNĐ</div>
          </RadioCard>
        </RadioGroup>
      </Block>

      <Block title="Swatch màu">
        <SwatchGroup options={colors} value={color} onValueChange={setColor} />
        <SwatchGroup options={colors} value={color} onValueChange={setColor} shape="round" />
        <p className="text-sm text-muted">
          Đang chọn: {colors.find((c) => c.value === color)?.name}
        </p>
      </Block>

      <Block title="Stepper">
        <Stepper
          steps={["Lựa chọn xe", "Nhập thông tin", "Đặt cọc xe"]}
          current={step}
          className="max-w-xl"
        />
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))}>
            Lùi
          </Button>
          <Button size="sm" onClick={() => setStep((s) => Math.min(2, s + 1))}>
            Bước tiếp theo
          </Button>
        </div>
      </Block>

      <Block title="Tabs">
        <Tabs defaultValue="personal" className="max-w-xl">
          <TabsList>
            <TabsTrigger value="personal">Dòng xe cá nhân</TabsTrigger>
            <TabsTrigger value="service">Dòng xe dịch vụ</TabsTrigger>
          </TabsList>
          <TabsContent value="personal">VF 3, VF 5, VF 6, VF 7, VF 8, VF 9…</TabsContent>
          <TabsContent value="service">Minio Green, Herio Green, Nerio Green…</TabsContent>
        </Tabs>
        <Tabs variant="pill" defaultValue="ext">
          <TabsList>
            <TabsTrigger value="ext">Ngoại thất</TabsTrigger>
            <TabsTrigger value="int">Nội thất</TabsTrigger>
          </TabsList>
        </Tabs>
        <Tabs variant="text" defaultValue="a">
          <TabsList>
            <TabsTrigger value="a">Xe cá nhân</TabsTrigger>
            <TabsTrigger value="b">Xe dịch vụ</TabsTrigger>
          </TabsList>
        </Tabs>
      </Block>

      <Block title="Accordion · FAQ">
        <Accordion type="single" collapsible className="max-w-2xl">
          <AccordionItem value="1">
            <AccordionTrigger>VF 8 giá bao nhiêu, lăn bánh hết bao nhiêu?</AccordionTrigger>
            <AccordionContent>
              VF 8 có 2 phiên bản: Eco và Plus. Giá lăn bánh gồm giá xe và các khoản phí đăng ký,
              tuỳ tỉnh/thành.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="2">
            <AccordionTrigger>VF 8 được bảo hành bao lâu?</AccordionTrigger>
            <AccordionContent>
              10 năm hoặc 200.000 km, tuỳ điều kiện nào đến trước.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Block>

      <Block title="Dialog · Toast · Badge">
        <div className="flex flex-wrap items-center gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Mở modal đăng nhập</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Đăng nhập</DialogTitle>
              <DialogDescription>Đăng nhập để tiếp tục đặt cọc.</DialogDescription>
              <div className="mt-6 space-y-4">
                <Input placeholder="Email" type="email" />
                <Input placeholder="Mật khẩu" type="password" />
                <Button block>Đăng nhập</Button>
              </div>
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Mở drawer phải</Button>
            </DialogTrigger>
            <DialogContent side="right">
              <DialogTitle>Menu</DialogTitle>
            </DialogContent>
          </Dialog>
          <Button variant="secondary" onClick={() => toast.success("Đặt lịch thành công!")}>
            Toast thành công
          </Button>
          <Button variant="secondary" onClick={() => toast.error("Mã ưu đãi không hợp lệ")}>
            Toast lỗi
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="success">Đã thanh toán</Badge>
          <Badge tone="warning">Chờ thanh toán</Badge>
          <Badge tone="danger">Thất bại</Badge>
          <Badge tone="brand">Mới</Badge>
          <Badge>Đã huỷ</Badge>
        </div>
      </Block>
    </>
  );
}
