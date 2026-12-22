// Kiểm tra công thức dự toán (F-25, F-26) với biểu phí và gói vay thật trong data/catalog.
// Chạy: npm test (Node 22, --experimental-strip-types để import thẳng file .ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import energy from "../data/catalog/energy.json" with { type: "json" };
import fees from "../data/catalog/fees.json" with { type: "json" };
import loans from "../data/catalog/loans.json" with { type: "json" };
import {
  fuelComparison,
  loanByYear,
  loanSchedule,
  monthsBetween,
  onRoadCost,
} from "../src/lib/estimate.ts";

const car = { type: "car", segment: "D-SUV", seats: 5, vinclub: "none", programs: [] };

test("ô tô điện ở Hà Nội: trước bạ 0%, biển 20 triệu, các khoản theo config", () => {
  const r = onRoadCost({ ...car, price: 898_000_000, province: "ha-noi" }, fees);
  const fee = Object.fromEntries(r.fees.map((l) => [l.key, l.amount]));
  assert.deepEqual(fee, {
    registrationTax: 0,
    plateFee: 20_000_000,
    roadFee: 1_560_000,
    insurance: 480_700,
    inspectionFee: 340_000,
    otherFees: 0,
  });
  assert.equal(r.total, 898_000_000 + 20_000_000 + 1_560_000 + 480_700 + 340_000);
});

test("tỉnh khu vực II, III và xe 7 chỗ, xe bán tải", () => {
  const dn = onRoadCost({ ...car, price: 500_000_000, province: "da-nang" }, fees);
  assert.equal(dn.fees.find((l) => l.key === "plateFee").amount, 1_000_000);
  const tq = onRoadCost({ ...car, seats: 7, price: 500_000_000, province: "tuyen-quang" }, fees);
  const tqFee = Object.fromEntries(tq.fees.map((l) => [l.key, l.amount]));
  assert.equal(tqFee.plateFee, 200_000);
  assert.equal(tqFee.insurance, 873_400);
  const pickup = onRoadCost({ ...car, segment: "Pickup", price: 1e9, province: "ha-noi" }, fees);
  const pFee = Object.fromEntries(pickup.fees.map((l) => [l.key, l.amount]));
  assert.equal(pFee.roadFee, 2_160_000);
  assert.equal(pFee.insurance, 1_026_300);
});

test("ưu đãi VinClub và chương trình trừ vào giá, trước bạ vẫn tính trên giá niêm yết", () => {
  const r = onRoadCost(
    {
      ...car,
      price: 740_000_000,
      province: "ho-chi-minh",
      vinclub: "platinum",
      programs: ["greenSwitch", "scooterTradeIn"],
    },
    fees,
  );
  assert.deepEqual(
    r.discounts.map((d) => [d.key, d.amount]),
    [
      ["vinclub.platinum", -7_400_000],
      ["program.greenSwitch", -29_600_000],
    ],
  );
  assert.equal(r.netPrice, 703_000_000);
});

test("xe máy điện: trước bạ 5% ở khu vực I, 2% nơi khác; biển theo mức giá", () => {
  const s = { type: "scooter", segment: null, seats: 2, vinclub: "none", programs: [] };
  const hn = onRoadCost({ ...s, price: 34_900_000, province: "ha-noi" }, fees);
  const hnFee = Object.fromEntries(hn.fees.map((l) => [l.key, l.amount]));
  assert.equal(hnFee.registrationTax, 1_745_000);
  assert.equal(hnFee.plateFee, 2_000_000);
  assert.equal(hnFee.insurance, 60_500);
  const nb = onRoadCost({ ...s, price: 12_200_000, province: "ninh-binh" }, fees);
  const nbFee = Object.fromEntries(nb.fees.map((l) => [l.key, l.amount]));
  assert.equal(nbFee.registrationTax, 244_000);
  assert.equal(nbFee.plateFee, 150_000);
});

test("trả góp dư nợ giảm dần: gốc đều, lãi giảm, tổng gốc bằng số vay", () => {
  const bank = loans.banks.find((b) => b.code === "vietcombank");
  const r = loanSchedule({ price: 600_000_000, downPaymentPercent: 20, termMonths: 60, bank });
  assert.equal(r.downPayment, 120_000_000);
  assert.equal(r.loanAmount, 480_000_000);
  assert.equal(r.rows.length, 60);
  assert.equal(r.rows[0].principal, 8_000_000);
  assert.equal(r.rows[0].interest, 2_800_000); // 480tr x 7% / 12
  assert.equal(r.rows[12].rate, 9.5); // tháng 13 thả nổi
  assert.equal(r.rows[12].interest, Math.round((384_000_000 * 9.5) / 1200));
  assert.equal(r.rows.at(-1).closing, 0);
  assert.equal(
    r.rows.reduce((s, x) => s + x.principal, 0),
    r.loanAmount,
  );
  assert.equal(r.totalSupport, 0);
  assert.equal(r.totalPayable, r.loanAmount + r.totalInterest);
});

test("gói VinFast hỗ trợ lãi: khách trả 6% trong thời gian hỗ trợ", () => {
  const bank = loans.banks.find((b) => b.code === "bidv");
  const pkg = loans.packages.find((p) => p.code === "vinfastSupport");
  const r = loanSchedule({
    price: 1_000_000_000,
    downPaymentPercent: 30,
    termMonths: 84,
    bank,
    pkg,
  });
  const first = r.rows[0];
  assert.equal(first.interest, Math.round((700_000_000 * 7.3) / 1200));
  assert.equal(first.support, Math.round((700_000_000 * 1.3) / 1200));
  assert.equal(first.interest - first.support, 3_500_000); // 700tr x 6% / 12
  assert.equal(r.rows[35].support > 0, true);
  assert.equal(r.rows[36].support, 0); // hết 36 tháng hỗ trợ
  assert.equal(r.totalPayable, r.loanAmount + r.totalInterest - r.totalSupport);
});

test("gói thường từ API có customerRate = null: không tính là gói hỗ trợ", () => {
  const input = {
    price: 860_000_000,
    downPaymentPercent: 20,
    termMonths: 60,
    bank: loans.banks[0],
  };
  const pkg = {
    code: "standard",
    maxTermMonths: 96,
    types: ["car"],
    customerRate: null,
    supportMonths: null,
  };
  assert.deepEqual(loanSchedule({ ...input, pkg }), loanSchedule(input));
});

test("gộp theo năm: tổng các năm bằng tổng khoản vay, năm cuối hết nợ", () => {
  const pkg = loans.packages.find((p) => p.code === "vinfastSupport");
  const r = loanSchedule({
    price: 700_000_000,
    downPaymentPercent: 20,
    termMonths: 60,
    bank: loans.banks[0],
    pkg,
  });
  const years = loanByYear(r.rows);
  const sum = (k) => years.reduce((s, y) => s + y[k], 0);
  assert.equal(years.length, 5);
  assert.equal(sum("principal"), r.loanAmount);
  assert.equal(sum("interest"), r.totalInterest);
  assert.equal(sum("payment"), r.totalPayable);
  assert.equal(years.at(-1).closing, 0);
});

const drive = { kmPerMonth: 1500, fuel: "petrol", litresPer100: 8, kwhPer100: 14 };

test("so sánh nhiên liệu: miễn phí sạc 25 tháng đầu, sau đó tính tiền điện", () => {
  const r = fuelComparison({ ...drive, freeCharging: true }, energy);
  assert.equal(r.freeMonths, 25); // 17/12/2026 -> 10/02/2029
  assert.deepEqual(r.month, { fuel: 120 * 18_044, electric: 0 });
  assert.deepEqual(
    r.byYear.map((y) => y.electric),
    [0, 0, 11, 12, 12].map((m) => m * 210 * 3858),
  );
  assert.equal(r.total.fuel, 120 * 18_044 * 60);
  assert.equal(r.total.electric, 35 * 210 * 3858);
});

test("so sánh nhiên liệu: không miễn phí sạc, dầu diesel, 0 km", () => {
  const r = fuelComparison({ ...drive, fuel: "diesel", freeCharging: false }, energy);
  assert.deepEqual(r.month, { fuel: 120 * 22_188, electric: 210 * 3858 });
  assert.equal(r.total.electric, r.year.electric * 5);
  const zero = fuelComparison({ ...drive, kmPerMonth: 0, freeCharging: false }, energy);
  assert.deepEqual(zero.total, { fuel: 0, electric: 0 });
});

test("số tháng giữa hai ngày: chỉ tính tháng trọn vẹn, không âm", () => {
  assert.equal(monthsBetween("2026-12-17", "2027-01-16"), 0);
  assert.equal(monthsBetween("2026-12-17", "2027-01-17"), 1);
  assert.equal(monthsBetween("2029-03-01", "2029-02-10"), 0);
});
