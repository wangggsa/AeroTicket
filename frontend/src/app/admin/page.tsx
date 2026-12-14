"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Database,
  RotateCcw,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  StatusBadge,
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ApiClientError, apiRequest } from "@/lib/api";
import { formatTanggalWaktuWib } from "@/lib/format";

interface StatusCount {
  status: string;
  jumlah: number;
}

interface AdminOverviewData {
  flightStatus: StatusCount[];
  bookingStatus: StatusCount[];
  checkin: {
    totalAktif: number;
    sudahCheckin: number;
    persentase: number;
  };
  refundStatus: StatusCount[];
  recentActivity: {
    idLog: number;
    aksi: string;
    entitas: string;
    ringkasan: string;
    createdAt: string;
    aktor: string;
  }[];
}

const ADMIN_MODULES = [
  {
    title: "Data Master",
    href: "/admin/master",
    icon: Database,
    description:
      "Kelola data bandara, maskapai, armada pesawat, rute penerbangan, serta layanan tambahan.",
    actionLabel: "Kelola Data Master",
  },
  {
    title: "Jadwal & Tarif",
    href: "/admin/penerbangan",
    icon: CalendarClock,
    description:
      "Atur jadwal penerbangan, terminal & gate keberangkatan, serta tarif dan kuota per kelas kabin.",
    actionLabel: "Kelola Jadwal & Tarif",
  },
  {
    title: "Persetujuan Refund",
    href: "/admin/refund",
    icon: RotateCcw,
    description:
      "Tinjau pengajuan pembatalan tiket, verifikasi potongan refund, dan proses penyelesaian dana.",
    actionLabel: "Kelola Refund",
  },
];

const STATUS_COLORS: Record<string, string> = {
  Terjadwal: "#1570EF",
  Berangkat: "#7651C8",
  Tiba: "#16845B",
  Tertunda: "#B7791F",
  Dibatalkan: "#D92D20",
};

export default function AdminDashboardPage() {
  const { token } = useAuth();
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredFlightStatus, setHoveredFlightStatus] =
    useState<StatusCount | null>(null);

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminOverviewData>("/admin/overview", {
        token,
      });
      setOverview(res);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal memuat ringkasan operasional."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const pendingRefundCount =
    overview?.refundStatus.find((r) => r.status === "Menunggu")?.jumlah ?? 0;

  const totalFlights =
    overview?.flightStatus.reduce((acc, item) => acc + item.jumlah, 0) ?? 0;

  const maxBookingCount = Math.max(
    1,
    ...(overview?.bookingStatus.map((b) => b.jumlah) ?? [1])
  );

  // Donut chart segments
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <AppShell requiredRole="ADMIN" title="Panel Operasional Admin">
      <div className="space-y-6">
        <p className="-mt-3 text-sm text-secondary">
          Pemantauan status penerbangan, progres check-in, antrean refund, dan
          aktivitas operasional terbaru.
        </p>

        {error && <ErrorState message={error} onRetry={loadOverview} />}

        {!loading && pendingRefundCount > 0 && (
          <div className="flex flex-col gap-3 rounded-lg border border-warning/40 bg-warning/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-warning"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {pendingRefundCount} pengajuan refund menunggu persetujuan
                </p>
                <p className="text-xs text-secondary">
                  Tinjau dan proses permintaan refund pelanggan agar tidak
                  menumpuk.
                </p>
              </div>
            </div>
            <Link
              href="/admin/refund"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Proses Refund
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface p-6">
              <LoadingSkeleton lines={4} />
            </div>
            <div className="rounded-lg border border-border bg-surface p-6">
              <LoadingSkeleton lines={4} />
            </div>
          </div>
        )}

        {!loading && overview && (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Donut Chart: Flight Status Distribution */}
              <section className="rounded-lg border border-border bg-surface p-6 shadow-sm">
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-foreground">
                    Distribusi Status Penerbangan
                  </h2>
                  <p className="text-xs text-secondary">
                    Proporsi seluruh jadwal penerbangan berdasarkan status
                    operasional.
                  </p>
                </div>

                {totalFlights === 0 ? (
                  <EmptyState
                    title="Belum ada jadwal penerbangan"
                    description="Tambahkan jadwal penerbangan di menu Jadwal & Tarif."
                  />
                ) : (
                  <div className="flex flex-col items-center gap-6 sm:flex-row">
                    <div className="relative h-36 w-36 shrink-0">
                      <svg
                        viewBox="0 0 140 140"
                        className="h-full w-full -rotate-90"
                        role="img"
                        aria-label="Donut chart distribusi status penerbangan"
                      >
                        {overview.flightStatus.map((item) => {
                          const fraction = item.jumlah / totalFlights;
                          const dashArray = `${fraction * circumference} ${circumference}`;
                          const dashOffset = -cumulativeOffset;
                          cumulativeOffset += fraction * circumference;
                          const color = STATUS_COLORS[item.status] ?? "#667085";

                          return (
                            <circle
                              key={item.status}
                              cx="70"
                              cy="70"
                              r={radius}
                              fill="transparent"
                              stroke={color}
                              strokeWidth="18"
                              strokeDasharray={dashArray}
                              strokeDashoffset={dashOffset}
                              className="cursor-pointer transition-opacity hover:opacity-80"
                              onMouseEnter={() => setHoveredFlightStatus(item)}
                              onMouseLeave={() => setHoveredFlightStatus(null)}
                            />
                          );
                        })}
                      </svg>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-xl font-bold text-foreground tabular-nums">
                          {hoveredFlightStatus
                            ? hoveredFlightStatus.jumlah
                            : totalFlights}
                        </span>
                        <span className="text-[11px] text-secondary">
                          {hoveredFlightStatus
                            ? hoveredFlightStatus.status
                            : "Total"}
                        </span>
                      </div>
                    </div>

                    <ul className="w-full flex-1 space-y-2 text-sm">
                      {overview.flightStatus.map((item) => {
                        const pct = Math.round(
                          (item.jumlah / totalFlights) * 100
                        );
                        const color = STATUS_COLORS[item.status] ?? "#667085";
                        return (
                          <li
                            key={item.status}
                            className="flex items-center justify-between rounded-md px-2 py-1 hover:bg-background"
                            onMouseEnter={() => setHoveredFlightStatus(item)}
                            onMouseLeave={() => setHoveredFlightStatus(null)}
                          >
                            <span className="flex items-center gap-2 text-foreground">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: color }}
                                aria-hidden="true"
                              />
                              {item.status}
                            </span>
                            <span className="font-semibold text-foreground tabular-nums">
                              {item.jumlah}{" "}
                              <span className="text-xs font-normal text-secondary">
                                ({pct}%)
                              </span>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </section>

              {/* Booking Activity & Check-in Progress */}
              <section className="flex flex-col justify-between gap-6 rounded-lg border border-border bg-surface p-6 shadow-sm">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Status Pemesanan &amp; Progres Check-in
                  </h2>
                  <p className="text-xs text-secondary">
                    Ringkasan pemesanan tiket dan rasio penumpang yang sudah
                    check-in.
                  </p>

                  <div className="mt-4 space-y-3">
                    {overview.bookingStatus.map((b) => {
                      const widthPct = Math.round(
                        (b.jumlah / maxBookingCount) * 100
                      );
                      return (
                        <div key={b.status} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-foreground">
                              {b.status}
                            </span>
                            <span className="font-semibold text-foreground tabular-nums">
                              {b.jumlah} pemesanan
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-border">
                            <div
                              className="h-full rounded-full bg-primary transition-all duration-300"
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-background p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <UserCheck
                        className="h-4 w-4 text-primary"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold text-foreground">
                        Progres Check-in Tiket Aktif
                      </span>
                    </div>
                    <span className="text-sm font-bold text-primary tabular-nums">
                      {overview.checkin.persentase}%
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full rounded-full bg-success transition-all duration-300"
                      style={{ width: `${overview.checkin.persentase}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-secondary tabular-nums">
                    {overview.checkin.sudahCheckin} dari{" "}
                    {overview.checkin.totalAktif} tiket aktif telah check-in
                    atau boarding.
                  </p>
                </div>
              </section>
            </div>

            {/* Recent Operational Activity */}
            <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
              <div className="border-b border-border px-6 py-4">
                <h2 className="text-base font-semibold text-foreground">
                  Aktivitas Operasional Terbaru
                </h2>
                <p className="text-xs text-secondary">
                  Catatan audit log sistem terbaru dari tindakan administrator
                  dan operasional.
                </p>
              </div>
              {overview.recentActivity.length === 0 ? (
                <EmptyState
                  title="Belum ada aktivitas tercatat"
                  description="Aktivitas admin akan muncul di sini."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wider text-secondary">
                      <tr>
                        <th className="px-6 py-3">Aksi</th>
                        <th className="px-6 py-3">Ringkasan</th>
                        <th className="px-6 py-3">Aktor</th>
                        <th className="px-6 py-3 text-right">Waktu</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {overview.recentActivity.map((act) => (
                        <tr key={act.idLog} className="hover:bg-background">
                          <td className="px-6 py-3.5">
                            <StatusBadge variant="neutral">
                              {act.aksi}
                            </StatusBadge>
                          </td>
                          <td className="px-6 py-3.5 text-foreground">
                            {act.ringkasan}
                          </td>
                          <td className="px-6 py-3.5 text-secondary">
                            {act.aktor}
                          </td>
                          <td className="px-6 py-3.5 text-right text-xs text-secondary tabular-nums">
                            {formatTanggalWaktuWib(act.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        <section
          aria-label="Navigasi Modul Admin"
          className="grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          {ADMIN_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <article
                key={mod.href}
                className="flex flex-col justify-between rounded-lg border border-border bg-surface p-6 shadow-sm transition-colors hover:border-primary/40"
              >
                <div>
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-foreground">
                    {mod.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-secondary">
                    {mod.description}
                  </p>
                </div>

                <div className="mt-6">
                  <Link
                    href={mod.href}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    <span>{mod.actionLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </AppShell>
  );
}
