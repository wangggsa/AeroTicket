"use client";

import { Button, ErrorState, LoadingSkeleton, StatusBadge } from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ApiClientError, apiRequest } from "@/lib/api";
import { formatTanggalWaktuWib } from "@/lib/format";
import { ArrowLeft, Plane, Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useCallback, useEffect, useState } from "react";

interface BoardingPassData {
  noTiket: string;
  statusTiket: string;
  kodeBoardingPass: string;
  waktuCheckIn: string | null;
  kodeBooking: string;
  namaLengkap: string;
  nomorKursi: string;
  namaKelas: string;
  noPenerbangan: string;
  namaMaskapai: string;
  waktuBerangkat: string;
  waktuTiba: string;
  terminalKeberangkatan: string | null;
  gateKeberangkatan: string | null;
  asal: { kodeIata: string; kota: string };
  tujuan: { kodeIata: string; kota: string };
}

export default function BoardingPassPage() {
  const params = useParams<{ noTiket: string }>();
  const { token } = useAuth();
  const [bp, setBp] = useState<BoardingPassData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBoardingPass = useCallback(async () => {
    if (!token || !params.noTiket) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<BoardingPassData>(
        `/checkin/boarding-pass/${params.noTiket}`,
        { token }
      );
      setBp(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Gagal memuat boarding pass.");
    } finally {
      setLoading(false);
    }
  }, [token, params.noTiket]);

  useEffect(() => {
    loadBoardingPass();
  }, [loadBoardingPass]);

  return (
    <main className="min-h-screen bg-background text-foreground p-6 print:bg-white print:p-0 flex flex-col items-center justify-center">
      <div className="w-full max-w-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/pelanggan">
            <Button variant="secondary" size="md">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali</span>
            </Button>
          </Link>
          {bp && (
            <Button variant="primary" size="lg" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Cetak / Simpan PDF</span>
            </Button>
          )}
        </div>

        {error ? (
          <ErrorState message={error} onRetry={loadBoardingPass} />
        ) : loading || !bp ? (
          <LoadingSkeleton lines={5} />
        ) : (
          <article className="rounded-card border border-border bg-surface overflow-hidden print:border-slate-300">
            <header className="border-b border-border bg-primary-soft px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-control bg-primary text-white">
                  <Plane className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.02em] text-primary">
                    Boarding Pass • AeroTiket
                  </p>
                  <p className="text-sm font-semibold text-foreground">{bp.namaMaskapai}</p>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-primary tabular-nums">
                {bp.kodeBoardingPass}
              </span>
            </header>

            <div className="p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-dashed border-border pb-5">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-secondary">Penumpang</p>
                  <h1 className="text-xl font-bold text-foreground">{bp.namaLengkap}</h1>
                  <p className="text-xs text-secondary tabular-nums">
                    PNR: <strong className="font-mono text-foreground">{bp.kodeBooking}</strong> •
                    E-Ticket: <strong className="font-mono text-foreground">{bp.noTiket}</strong>
                  </p>
                </div>
                <div className="text-left sm:text-right space-y-1">
                  <p className="text-xs font-medium text-secondary">Kursi / Kelas</p>
                  <p className="text-2xl font-bold text-primary tabular-nums">{bp.nomorKursi}</p>
                  <p className="text-xs font-semibold text-foreground">{bp.namaKelas}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 items-center text-center gap-4 tabular-nums">
                <div>
                  <p className="text-3xl font-bold text-foreground">{bp.asal.kodeIata}</p>
                  <p className="text-xs text-secondary">{bp.asal.kota}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-primary">{bp.noPenerbangan}</p>
                  <div className="text-secondary text-xs">→</div>
                </div>
                <div>
                  <p className="text-3xl font-bold text-foreground">{bp.tujuan.kodeIata}</p>
                  <p className="text-xs text-secondary">{bp.tujuan.kota}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 rounded-control border border-border bg-background p-4 text-sm tabular-nums">
                <div>
                  <p className="text-xs text-secondary">Waktu Berangkat</p>
                  <p className="font-semibold text-foreground">
                    {formatTanggalWaktuWib(bp.waktuBerangkat)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-secondary">Waktu Tiba</p>
                  <p className="font-semibold text-foreground">
                    {formatTanggalWaktuWib(bp.waktuTiba)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-secondary">Terminal / Gate</p>
                  <p className="font-semibold text-foreground">
                    {bp.terminalKeberangkatan ?? "-"} / {bp.gateKeberangkatan ?? "-"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-secondary">
                <span>
                  Check-in:{" "}
                  {bp.waktuCheckIn ? formatTanggalWaktuWib(bp.waktuCheckIn) : "-"}
                </span>
                <StatusBadge variant="success">{bp.statusTiket}</StatusBadge>
              </div>
            </div>
          </article>
        )}
      </div>
    </main>
  );
}
