import { describe, expect, it } from "vitest";
import { formatRupiah, formatTanggalWaktuWib } from "../src/lib/format";

describe("format utilities", () => {
  it("memformat angka ke format Rupiah Indonesia", () => {
    expect(formatRupiah(1350000)).toContain("1.350.000");
  });

  it("mengembalikan '-' untuk tanggal yang tidak valid", () => {
    expect(formatTanggalWaktuWib("invalid-date")).toBe("-");
  });
});
