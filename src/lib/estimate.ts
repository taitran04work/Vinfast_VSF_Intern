/**
 * Công thức dự toán lăn bánh (F-25) và trả góp (F-26). Hàm thuần, không import gì để chạy được cả
 * trong trình duyệt lẫn test bằng Node (`npm test`). Biểu phí và gói vay lấy qua src/lib/catalog
 * (DB, admin sửa được; JSON là dữ liệu dự phòng).
 */

export type Area = "areaI" | "areaII" | "areaIII";

export type FeeConfig = {
  asOf: string;
  car: {
    registrationTax: {
      evRate: number;
      evUntil: string;
      standardRate: number;
      byProvince: Record<string, number>;
    };
    plateFee: Record<Area, number>;
    roadFeePerYear: { passenger: number; cargo: number };
    insurancePerYear: { under6Seats: number; from6To11Seats: number; cargo: number };
    inspectionFee: number;
    otherFees: number;
    cargoSegments: string[];
  };
  scooter: {
    registrationTax: { areaIRate: number; standardRate: number };
    /** `brackets` là các mốc giá xe; mỗi khu vực có số mức = số mốc + 1 */
    plateFee: { brackets: number[] } & Record<Area, number[]>;
    roadFeePerYear: number;
    insurancePerYear: number;
    inspectionFee: number;
    otherFees: number;
  };
  areas: { areaI: string[]; areaII: string[] };
  promotions: {
    vinclub: { code: string; percent: number }[];
    programs: Promotion[];
  };
};

export type Promotion = {
  code: string;
  percent?: number;
  amount?: number;
  types: ("car" | "scooter")[];
};

export type Bank = {
  code: string;
  name: string;
  /** %/năm trong thời gian cố định */
  rate: number;
  fixedMonths: number;
  /** %/năm sau thời gian cố định */
  floatingRate: number;
};

export type LoanPackage = {
  code: string;
  maxTermMonths: number;
  types: ("car" | "scooter")[];
  /** Gói hỗ trợ: khách chỉ trả lãi này (%/năm) trong `supportMonths` tháng đầu, VinFast trả phần chênh */
  customerRate?: number | null;
  supportMonths?: number | null;
};

export type LoanConfig = {
  asOf: string;
  minDownPaymentPercent: number;
  maxDownPaymentPercent: number;
  downPaymentStep: number;
  terms: number[];
  banks: Bank[];
  packages: LoanPackage[];
};

/** Làm tròn tới nghìn đồng như bảng giá của hãng */
const roundThousand = (n: number) => Math.round(n / 1000) * 1000;

export function areaOf(province: string, fees: FeeConfig): Area {
  if (fees.areas.areaI.includes(province)) return "areaI";
  if (fees.areas.areaII.includes(province)) return "areaII";
  return "areaIII";
}

export type OnRoadInput = {
  type: "car" | "scooter";
  /** Phân khúc trong catalog (Pickup, VAN… tính phí như xe chở hàng) */
  segment: string | null;
  seats: number;
  /** Giá niêm yết đã gồm phiên bản, màu, pin */
  price: number;
  province: string;
  vinclub: string;
  programs: string[];
};

export type OnRoadLine = { key: string; amount: number; rate?: number };
export type DiscountLine = OnRoadLine & { kind: "vinclub" | "program"; code: string };

export type OnRoadResult = {
  price: number;
  discounts: DiscountLine[];
  /** Giá sau ưu đãi */
  netPrice: number;
  fees: OnRoadLine[];
  total: number;
};

/**
 * Chi phí lăn bánh. Lệ phí trước bạ tính trên giá niêm yết (giá tính lệ phí trước bạ do Bộ Tài chính
 * ban hành theo giá bán của hãng), không trừ ưu đãi. Ô tô điện chạy pin áp `evRate` (0% đến `evUntil`).
 */
export function onRoadCost(input: OnRoadInput, fees: FeeConfig): OnRoadResult {
  const { price, type } = input;
  const discounts: DiscountLine[] = [];
  const tier = fees.promotions.vinclub.find((v) => v.code === input.vinclub);
  if (tier && tier.percent > 0) {
    discounts.push({
      key: `vinclub.${tier.code}`,
      kind: "vinclub",
      code: tier.code,
      rate: tier.percent,
      amount: -roundThousand((price * tier.percent) / 100),
    });
  }
  for (const p of fees.promotions.programs) {
    if (!input.programs.includes(p.code) || !p.types.includes(type)) continue;
    const amount = p.percent ? roundThousand((price * p.percent) / 100) : (p.amount ?? 0);
    discounts.push({
      key: `program.${p.code}`,
      kind: "program",
      code: p.code,
      rate: p.percent,
      amount: -amount,
    });
  }
  const netPrice = Math.max(0, price + discounts.reduce((s, d) => s + d.amount, 0));

  const area = areaOf(input.province, fees);
  const lines: OnRoadLine[] = [];
  if (type === "car") {
    const car = fees.car;
    const rate = car.registrationTax.evRate;
    const cargo = !!input.segment && car.cargoSegments.includes(input.segment);
    lines.push({ key: "registrationTax", rate, amount: roundThousand((price * rate) / 100) });
    lines.push({ key: "plateFee", amount: car.plateFee[area] });
    lines.push({
      key: "roadFee",
      amount: cargo ? car.roadFeePerYear.cargo : car.roadFeePerYear.passenger,
    });
    lines.push({
      key: "insurance",
      amount: cargo
        ? car.insurancePerYear.cargo
        : input.seats < 6
          ? car.insurancePerYear.under6Seats
          : car.insurancePerYear.from6To11Seats,
    });
    lines.push({ key: "inspectionFee", amount: car.inspectionFee });
    lines.push({ key: "otherFees", amount: car.otherFees });
  } else {
    const sc = fees.scooter;
    const rate = area === "areaI" ? sc.registrationTax.areaIRate : sc.registrationTax.standardRate;
    const bracket = sc.plateFee.brackets.filter((b) => price > b).length;
    lines.push({ key: "registrationTax", rate, amount: roundThousand((price * rate) / 100) });
    lines.push({ key: "plateFee", amount: sc.plateFee[area][bracket] });
    lines.push({ key: "roadFee", amount: sc.roadFeePerYear });
    lines.push({ key: "insurance", amount: sc.insurancePerYear });
    lines.push({ key: "inspectionFee", amount: sc.inspectionFee });
    lines.push({ key: "otherFees", amount: sc.otherFees });
  }
  const total = netPrice + lines.reduce((s, l) => s + l.amount, 0);
  return { price, discounts, netPrice, fees: lines, total };
}

/** Lệ phí trước bạ tiêu chuẩn của tỉnh (khi hết ưu đãi xe điện), để hiện chú thích */
export function standardCarTaxRate(province: string, fees: FeeConfig): number {
  return fees.car.registrationTax.byProvince[province] ?? fees.car.registrationTax.standardRate;
}

export type LoanInput = {
  /** Giá tính vay: niêm yết hoặc giá sau ưu đãi khách nhập */
  price: number;
  downPaymentPercent: number;
  termMonths: number;
  bank: Bank;
  pkg?: LoanPackage;
};

export type LoanRow = {
  month: number;
  /** Dư nợ đầu kỳ */
  opening: number;
  principal: number;
  /** Lãi ngân hàng tính trên dư nợ đầu kỳ */
  interest: number;
  /** Phần lãi VinFast trả thay */
  support: number;
  /** Khách trả trong tháng: gốc + lãi - hỗ trợ */
  payment: number;
  closing: number;
  /** Lãi suất ngân hàng áp cho tháng này (%/năm) */
  rate: number;
};

export type LoanResult = {
  downPayment: number;
  loanAmount: number;
  totalInterest: number;
  totalSupport: number;
  /** Tổng khách trả cho ngân hàng: gốc + lãi - hỗ trợ */
  totalPayable: number;
  rows: LoanRow[];
};

/**
 * Lịch trả nợ dư nợ giảm dần: gốc chia đều (tháng cuối nhận phần lẻ), lãi tháng = dư nợ đầu kỳ x
 * lãi năm / 12, làm tròn tới đồng. Lãi cố định `fixedMonths` tháng đầu rồi thả nổi.
 */
export function loanSchedule(input: LoanInput): LoanResult {
  const { price, termMonths, bank, pkg } = input;
  const downPayment = Math.round((price * input.downPaymentPercent) / 100);
  const loanAmount = price - downPayment;
  const basePrincipal = Math.floor(loanAmount / termMonths);
  const rows: LoanRow[] = [];
  let balance = loanAmount;
  let totalInterest = 0;
  let totalSupport = 0;
  for (let month = 1; month <= termMonths; month++) {
    const rate = month <= bank.fixedMonths ? bank.rate : bank.floatingRate;
    const principal = month === termMonths ? balance : basePrincipal;
    const interest = Math.round((balance * rate) / 1200);
    const supported =
      pkg?.customerRate != null && month <= (pkg.supportMonths ?? 0)
        ? Math.max(0, rate - pkg.customerRate)
        : 0;
    const support = Math.min(interest, Math.round((balance * supported) / 1200));
    rows.push({
      month,
      opening: balance,
      principal,
      interest,
      support,
      payment: principal + interest - support,
      closing: balance - principal,
      rate,
    });
    balance -= principal;
    totalInterest += interest;
    totalSupport += support;
  }
  return {
    downPayment,
    loanAmount,
    totalInterest,
    totalSupport,
    totalPayable: loanAmount + totalInterest - totalSupport,
    rows,
  };
}

export type LoanYear = {
  year: number;
  principal: number;
  interest: number;
  support: number;
  payment: number;
  closing: number;
};

/** Gộp lịch trả nợ theo từng năm vay (12 tháng), cho biểu đồ và bảng rút gọn */
export function loanByYear(rows: LoanRow[]): LoanYear[] {
  const years: LoanYear[] = [];
  for (const r of rows) {
    const i = Math.floor((r.month - 1) / 12);
    const y = (years[i] ??= {
      year: i + 1,
      principal: 0,
      interest: 0,
      support: 0,
      payment: 0,
      closing: 0,
    });
    y.principal += r.principal;
    y.interest += r.interest;
    y.support += r.support;
    y.payment += r.payment;
    y.closing = r.closing;
  }
  return years;
}

// --- So sánh chi phí nhiên liệu (F-13) ---

export type FuelKind = "petrol" | "diesel";

export type EnergyConfig = {
  /** Ngày áp dụng giá, cũng là mốc bắt đầu tính */
  asOf: string;
  /** đồng/lít */
  fuels: Record<FuelKind, number>;
  /** đồng/kWh tại trạm sạc */
  electricity: number;
  freeCharging: { until: string; sessionsPerMonth: number };
};

export type FuelInput = {
  kmPerMonth: number;
  fuel: FuelKind;
  /** Mức tiêu thụ của xe xăng/dầu, lít/100 km */
  litresPer100: number;
  /** Điện năng tiêu thụ của xe điện, kWh/100 km */
  kwhPer100: number;
  /** Áp dụng chính sách miễn phí sạc */
  freeCharging: boolean;
};

/** Số tháng trọn vẹn từ ngày `from` đến ngày `to` (yyyy-mm-dd); không âm */
export function monthsBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split("-").map(Number);
  const [y2, m2, d2] = to.split("-").map(Number);
  return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0));
}

/**
 * Chi phí nhiên liệu và tiền điện từng năm trong `years` năm, giá giữ nguyên. Trong thời gian miễn phí
 * sạc tiền điện bằng 0; các tháng sau tính theo đơn giá trạm sạc.
 */
export function fuelComparison(input: FuelInput, energy: EnergyConfig, years = 5) {
  const hundredKm = input.kmPerMonth / 100;
  const fuelMonth = hundredKm * input.litresPer100 * energy.fuels[input.fuel];
  const paidMonth = hundredKm * input.kwhPer100 * energy.electricity;
  const freeMonths = input.freeCharging ? monthsBetween(energy.asOf, energy.freeCharging.until) : 0;
  const byYear = Array.from({ length: years }, (_, i) => {
    const free = Math.min(12, Math.max(0, freeMonths - i * 12));
    return { fuel: Math.round(fuelMonth * 12), electric: Math.round(paidMonth * (12 - free)) };
  });
  const total = (k: "fuel" | "electric") => byYear.reduce((s, y) => s + y[k], 0);
  return {
    freeMonths,
    /** Tiền điện mỗi tháng khi hết miễn phí */
    paidMonth: Math.round(paidMonth),
    month: { fuel: Math.round(fuelMonth), electric: freeMonths > 0 ? 0 : Math.round(paidMonth) },
    year: byYear[0],
    total: { fuel: total("fuel"), electric: total("electric") },
    byYear,
  };
}
