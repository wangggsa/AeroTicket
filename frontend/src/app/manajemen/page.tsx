"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Filter,
  Plane,
  TrendingUp,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { apiRequest } from "@/lib/api";
import { cn } from "@/lib/cn";

interface DashboardData {
  kpi: {
    totalPemesanan: number;
    totalPendapatanPembayaran: number;
    tiketTerjual: number;
    jumlahPembatalan: number;
    totalRefundDisetujui: number;
  };
  trenHarian: { tanggal: string; jumlahBooking: number; pendapatan: number }[];
  performaMaskapai: {
    namaMaskapai: string;
    tiketTerjual: number;
    pendapatanTiket: number;
  }[];
  ruteTerlaris: { asal: string; tujuan: string; tiketTerjual: number }[];
  keterisianKursi: {
    noPenerbangan: string;
    rute: string;
    kapasitas: number;
    terisi: number;
    persentaseTerisi: number;
  }[];
}

type PresetKey = "today" | "7d" | "30d" | "month" | "all";

function formatRupiah(val: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export default function ManajemenDashboardPage() {
  const { token } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<PresetKey>("all");
  const [startDate, setStartDate] = useState("2025-01-01");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);

  const loadData = useCallback(
    async (sDate = startDate, eDate = endDate) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const res = await apiRequest<DashboardData>(
          `/reports/dashboard?startDate=${sDate}&endDate=${eDate}`,
          { token }
        );
        setData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat laporan");
      } finally {
        setLoading(false);
      }
    },
    [token, startDate, endDate]
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function applyPreset(preset: PresetKey) {
    const now = new Date();
    let s = "2025-01-01";
    let e = "2026-12-31";
    if (preset === "today") {
      s = toIsoDate(now);
      e = toIsoDate(now);
    } else if (preset === "7d") {
      const prev = new Date(now);
      prev.setDate(now.getDate() - 6);
      s = toIsoDate(prev);
      e = toIsoDate(now);
    } else if (preset === "30d") {
      const prev = new Date(now);
      prev.setDate(now.getDate() - 29);
      s = toIsoDate(prev);
      e = toIsoDate(now);
    } else if (preset === "month") {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      s = toIsoDate(first);
      e = toIsoDate(now);
    }
    setActivePreset(preset);
    setStartDate(s);
    setEndDate(e);
    void loadData(s, e);
  }

  const maxTrendRev = Math.max(
    1,
    ...(data?.trenHarian.map((t) => t.pendapatan) ?? [1])
  );
  const maxAirlineRev = Math.max(
    1,
    ...(data?.performaMaskapai.map((m) => m.pendapatanTiket) ?? [1])
  );
  const maxRouteTickets = Math.max(
    1,
    ...(data?.ruteTerlaris.map((r) => r.tiketTerjual) ?? [1])
  );

  return (
    <AppShell requiredRole="MANAJEMEN" title="Dashboard Manajemen">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <p className="-mt-3 text-sm text-secondary">
              Ringkasan pendapatan, tren transaksi harian, performa maskapai,
              rute terlaris, dan tingkat keterisian kursi.
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { key: "all", label: "Semua Periode" },
                  { key: "today", label: "Hari Ini" },
                  { key: "7d", label: "7 Hari Terakhir" },
                  { key: "30d", label: "30 Hari Terakhir" },
                  { key: "month", label: "Bulan Ini" },
                ] as { key: PresetKey; label: string }[]
              ).map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => applyPreset(p.key)}
                  className={cn(
                    "h-9 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    activePreset === p.key
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border bg-surface text-secondary hover:text-foreground"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActivePreset("all");
              void loadData();
            }}
            className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm sm:flex-row sm:items-end"
          >
            <Input
              label="Tanggal Mulai"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="tabular-nums"
            />
            <Input
              label="Tanggal Akhir"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="tabular-nums"
            />
            <Button type="submit" size="lg" isLoading={loading}>
              <Filter className="h-4 w-4" aria-hidden="true" />
              Terapkan
            </Button>
          </form>
        </div>

        {error && <ErrorState message={error} onRetry={() => void loadData()} />}

        {loading && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="rounded-lg border border-border bg-surface p-5"
                >
                  <LoadingSkeleton lines={2} />
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-border bg-surface p-6">
              <LoadingSkeleton lines={5} />
            </div>
          </div>
        )}

        {!loading && data && (
          <>
            <section
              aria-label="Indikator Kinerja Utama"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              <article className="min-w-0 rounded-lg border border-border bg-surface p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-secondary">
                    Total Pendapatan Lunas
                  </p>
                  <TrendingUp
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 break-words text-xl font-bold text-foreground tabular-nums sm:text-2xl">
                  {formatRupiah(data.kpi.totalPendapatanPembayaran)}
                </p>
                <p className="mt-1 text-xs text-secondary tabular-nums">
                  {data.kpi.totalPemesanan} pemesanan tercatat
                </p>
              </article>

              <article className="min-w-0 rounded-lg border border-border bg-surface p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-secondary">
                    Tiket Terjual
                  </p>
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-success"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-bold text-foreground tabular-nums">
                  {data.kpi.tiketTerjual}
                </p>
                <p className="mt-1 text-xs text-secondary">
                  Tiket aktif, check-in &amp; digunakan
                </p>
              </article>

              <article className="min-w-0 rounded-lg border border-border bg-surface p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-secondary">
                    Pembatalan Disetujui
                  </p>
                  <Users
                    className="h-4 w-4 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-bold text-foreground tabular-nums">
                  {data.kpi.jumlahPembatalan}
                </p>
                <p className="mt-1 break-words text-xs text-secondary tabular-nums">
                  Total refund: {formatRupiah(data.kpi.totalRefundDisetujui)}
                </p>
              </article>

              <article className="min-w-0 rounded-lg border border-border bg-surface p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-secondary">
                    Rute Terpantau
                  </p>
                  <Plane
                    className="h-4 w-4 shrink-0 text-info"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-bold text-foreground tabular-nums">
                  {data.ruteTerlaris.length}
                </p>
                <p className="mt-1 text-xs text-secondary">
                  Rute aktif dengan penjualan
                </p>
              </article>
            </section>

            {/* Revenue Trend Chart */}
            <section className="rounded-lg border border-border bg-surface p-6 shadow-sm">
              <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Tren Pendapatan Harian
                  </h2>
                  <p className="text-xs text-secondary">
                    Pendapatan pembayaran berhasil (IDR) per tanggal transaksi.
                  </p>
                </div>
                {hoveredTrendIdx !== null &&
                  data.trenHarian[hoveredTrendIdx] && (
                    <div className="rounded-md border border-border bg-background px-3 py-1.5 text-xs">
                      <span className="font-medium text-secondary tabular-nums">
                        {data.trenHarian[hoveredTrendIdx].tanggal}:{" "}
                      </span>
                      <span className="font-bold text-primary tabular-nums">
                        {formatRupiah(
                          data.trenHarian[hoveredTrendIdx].pendapatan
                        )}
                      </span>{" "}
                      <span className="text-secondary tabular-nums">
                        ({data.trenHarian[hoveredTrendIdx].jumlahBooking}{" "}
                        booking)
                      </span>
                    </div>
                  )}
              </div>

              {data.trenHarian.length === 0 ? (
                <EmptyState
                  icon={<TrendingUp className="h-6 w-6" aria-hidden="true" />}
                  title="Belum ada tren transaksi"
                  description="Tidak ada transaksi pada rentang tanggal yang dipilih."
                />
              ) : (
                <div className="flex h-48 items-end gap-2 overflow-x-auto pt-4">
                  {data.trenHarian.map((t, idx) => {
                    const heightPct = Math.max(
                      6,
                      Math.round((t.pendapatan / maxTrendRev) * 100)
                    );
                    return (
                      <div
                        key={t.tanggal}
                        className="group flex min-w-[36px] flex-1 flex-col items-center gap-2"
                        onMouseEnter={() => setHoveredTrendIdx(idx)}
                        onMouseLeave={() => setHoveredTrendIdx(null)}
                      >
                        <div className="flex h-36 w-full items-end justify-center">
                          <div
                            className="w-full max-w-[32px] rounded-t-md bg-primary/80 transition-all duration-200 group-hover:bg-primary"
                            style={{ height: `${heightPct}%` }}
                            title={`${t.tanggal}: ${formatRupiah(t.pendapatan)}`}
                          />
                        </div>
                        <span className="text-[10px] text-secondary tabular-nums">
                          {t.tanggal.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Airline Revenue & Top Routes Visualizations */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-lg border border-border bg-surface p-6 shadow-sm">
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-foreground">
                    Perbandingan Pendapatan Maskapai
                  </h2>
                  <p className="text-xs text-secondary">
                    Kontribusi pendapatan tiket (IDR) per maskapai.
                  </p>
                </div>
                {data.performaMaskapai.length === 0 ? (
                  <EmptyState
                    icon={<BarChart3 className="h-6 w-6" aria-hidden="true" />}
                    title="Belum ada data maskapai"
                    description="Tidak ada penjualan tiket pada rentang tanggal ini."
                  />
                ) : (
                  <div className="space-y-3">
                    {data.performaMaskapai.map((m) => {
                      const pct = Math.round(
                        (m.pendapatanTiket / maxAirlineRev) * 100
                      );
                      return (
                        <div key={m.namaMaskapai} className="space-y-1">
                          <div className="flex justify-between gap-2 text-xs">
                            <span className="font-medium text-foreground">
                              {m.namaMaskapai}
                            </span>
                            <span className="font-semibold text-foreground tabular-nums">
                              {formatRupiah(m.pendapatanTiket)}
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-border">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="rounded-lg border border-border bg-surface p-6 shadow-sm">
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-foreground">
                    Rute Terlaris (Horizontal Bar)
                  </h2>
                  <p className="text-xs text-secondary">
                    Jumlah tiket terjual pada masing-masing rute penerbangan.
                  </p>
                </div>
                {data.ruteTerlaris.length === 0 ? (
                  <EmptyState
                    icon={<Plane className="h-6 w-6" aria-hidden="true" />}
                    title="Belum ada data rute"
                    description="Tidak ada rute terjual pada rentang tanggal ini."
                  />
                ) : (
                  <div className="space-y-3">
                    {data.ruteTerlaris.map((r, idx) => {
                      const pct = Math.round(
                        (r.tiketTerjual / maxRouteTickets) * 100
                      );
                      return (
                        <div
                          key={`${r.asal}-${r.tujuan}-${idx}`}
                          className="space-y-1"
                        >
                          <div className="flex justify-between gap-2 text-xs">
                            <span className="font-medium text-foreground">
                              {r.asal} → {r.tujuan}
                            </span>
                            <span className="font-semibold text-primary tabular-nums">
                              {r.tiketTerjual} tiket
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-border">
                            <div
                              className="h-full rounded-full bg-info"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Load Factor Table */}
            <section className="rounded-lg border border-border bg-surface shadow-sm">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold text-foreground">
                  Load Factor (Keterisian Kursi per Penerbangan)
                </h2>
              </div>
              {data.keterisianKursi.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-6 w-6" aria-hidden="true" />}
                  title="Belum ada data keterisian kursi"
                  description="Tidak ada jadwal penerbangan aktif pada periode ini."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wider text-secondary">
                      <tr>
                        <th className="px-5 py-3">No. Penerbangan</th>
                        <th className="px-5 py-3">Rute</th>
                        <th className="px-5 py-3 text-right">Terisi</th>
                        <th className="px-5 py-3 text-right">Kapasitas</th>
                        <th className="px-5 py-3 text-right">Load Factor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.keterisianKursi.map((k) => {
                        const pct = Math.min(k.persentaseTerisi, 100);
                        return (
                          <tr
                            key={k.noPenerbangan}
                            className="hover:bg-background"
                          >
                            <td className="px-5 py-3.5 font-mono font-semibold text-primary">
                              {k.noPenerbangan}
                            </td>
                            <td className="px-5 py-3.5 text-foreground">
                              {k.rute}
                            </td>
                            <td className="px-5 py-3.5 text-right text-foreground tabular-nums">
                              {k.terisi}
                            </td>
                            <td className="px-5 py-3.5 text-right text-secondary tabular-nums">
                              {k.kapasitas}
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="flex items-center justify-end gap-3">
                                <div
                                  className="h-2 w-24 overflow-hidden rounded-full bg-border"
                                  aria-hidden="true"
                                >
                                  <div
                                    className="h-full rounded-full bg-primary"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="w-14 text-right font-semibold text-foreground tabular-nums">
                                  {k.persentaseTerisi}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
