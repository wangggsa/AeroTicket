"use client";

import { AppShell } from "@/components/layout/AppShell";
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  StatusBadge,
  type StatusBadgeVariant,
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ApiClientError, apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggalWaktuWib } from "@/lib/format";
import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";

interface BookingSummary {
  idPemesanan: number;
  kodeBooking: string;
  tanggalPesan: string;
  status: string;
  totalTagihan: number;
  batasWaktuBayar: string | null;
  jumlahTiket: number;
}

function getBookingBadgeVariant(status: string): StatusBadgeVariant {
  if (status === "Lunas") return "success";
  if (status === "Menunggu") return "warning";
  return "error";
}

export default function PelangganDashboardPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<BookingSummary[]>("/bookings", { token });
      setBookings(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Gagal memuat riwayat pemesanan.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  return (
    <AppShell requiredRole="PELANGGAN" title="Riwayat Pemesanan & Tiket Saya">
      <div className="space-y-4">
        {error ? (
          <ErrorState message={error} onRetry={loadBookings} />
        ) : loading ? (
          <div className="space-y-4">
            <LoadingSkeleton lines={2} />
            <LoadingSkeleton lines={2} />
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            title="Belum ada pemesanan tiket"
            description="Cari jadwal penerbangan dan buat pemesanan pertama Anda."
            action={
              <Link href="/penerbangan">
                <Button variant="primary" size="lg">
                  Cari Penerbangan
                </Button>
              </Link>
            }
          />
        ) : (
          bookings.map((b) => (
            <article
              key={b.idPemesanan}
              className="rounded-card border border-border bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-lg font-bold text-primary">{b.kodeBooking}</span>
                  <StatusBadge variant={getBookingBadgeVariant(b.status)}>{b.status}</StatusBadge>
                </div>
                <p className="text-xs text-secondary tabular-nums">
                  Dipesan: {formatTanggalWaktuWib(b.tanggalPesan)} • {b.jumlahTiket} tiket
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <p className="font-bold text-lg text-foreground tabular-nums">
                  {formatRupiah(b.totalTagihan)}
                </p>
                {b.status === "Menunggu" && (
                  <Link href={`/pembayaran/${b.kodeBooking}`}>
                    <Button variant="primary" size="lg">
                      Bayar Sekarang
                    </Button>
                  </Link>
                )}
                <Link href={`/pembayaran/${b.kodeBooking}`}>
                  <Button variant="secondary" size="lg">
                    Detail
                  </Button>
                </Link>
              </div>
            </article>
          ))
        )}
      </div>
    </AppShell>
  );
}
