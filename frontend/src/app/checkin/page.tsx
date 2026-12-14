"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  PlaneTakeoff,
  Search,
  Ticket,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Alert,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  StatusBadge,
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { apiRequest } from "@/lib/api";

interface CheckinTicketRow {
  idTiket: number;
  noTiket: string;
  statusTiket: string;
  kodeBoardingPass: string | null;
  kodeBooking: string;
  statusPemesanan: string;
  namaLengkap: string;
  nomorKursi: string;
  noPenerbangan: string;
  waktuBerangkat: string;
  statusPenerbangan: string;
  asalKode: string;
  tujuanKode: string;
}

function getTicketStatusVariant(
  status: string
): "success" | "warning" | "error" | "info" | "neutral" | "primary" {
  switch (status) {
    case "Digunakan":
      return "success";
    case "Check-in":
      return "primary";
    case "Aktif":
      return "info";
    case "Dibatalkan":
      return "error";
    default:
      return "neutral";
  }
}

function getBookingStatusVariant(
  status: string
): "success" | "warning" | "error" | "info" | "neutral" {
  switch (status) {
    case "Lunas":
      return "success";
    case "Menunggu Pembayaran":
      return "warning";
    case "Dibatalkan":
      return "error";
    default:
      return "neutral";
  }
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CheckinPage() {
  const { token } = useAuth();
  const [queryText, setQueryText] = useState("");
  const [results, setResults] = useState<CheckinTicketRow[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [processingTicket, setProcessingTicket] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSearch(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!token || !queryText.trim()) return;

    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    setHasSearched(true);

    try {
      const data = await apiRequest<CheckinTicketRow[]>(
        `/checkin/search?q=${encodeURIComponent(queryText.trim())}`,
        { token }
      );
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mencari tiket");
    } finally {
      setLoading(false);
    }
  }

  async function handleCheckin(noTiket: string) {
    if (!token) return;

    setProcessingTicket(noTiket);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await apiRequest<{ kodeBoardingPass: string }>("/checkin", {
        method: "POST",
        token,
        body: { noTiket },
      });
      setSuccessMsg(
        `Check-in berhasil untuk tiket ${noTiket}. Kode Boarding Pass: ${res.kodeBoardingPass}`
      );
      await handleSearch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check-in gagal");
    } finally {
      setProcessingTicket(null);
    }
  }

  async function handleBoard(noTiket: string) {
    if (!token) return;

    setProcessingTicket(noTiket);
    setError(null);
    setSuccessMsg(null);

    try {
      await apiRequest("/checkin/board", {
        method: "POST",
        token,
        body: { noTiket },
      });
      setSuccessMsg(
        `Penumpang tiket ${noTiket} berhasil ditandai sudah boarding.`
      );
      await handleSearch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Proses boarding gagal");
    } finally {
      setProcessingTicket(null);
    }
  }

  return (
    <AppShell title="Portal Check-in" requiredRole="PETUGAS_CHECKIN">
      <div className="space-y-6">
        <p className="-mt-3 text-sm text-secondary">
          Verifikasi tiket penumpang berdasarkan kode booking (PNR), nomor
          tiket, atau nama lengkap.
        </p>

        <section
          aria-label="Pencarian tiket penumpang"
          className="rounded-lg border border-border bg-surface p-4 shadow-sm sm:p-6"
        >
          <form
            onSubmit={handleSearch}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <Input
                label="Cari Penumpang atau Tiket"
                placeholder="Masukkan Kode Booking (PNR), No. Tiket, atau Nama Penumpang..."
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              size="lg"
              isLoading={loading}
              disabled={!queryText.trim()}
              className="w-full sm:w-auto"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Cari Tiket
            </Button>
          </form>
        </section>

        {error && (
          <ErrorState
            message={error}
            onRetry={queryText.trim() ? () => void handleSearch() : undefined}
          />
        )}

        {successMsg && (
          <Alert variant="success" title="Proses Berhasil">
            {successMsg}
          </Alert>
        )}

        {loading && (
          <div className="rounded-lg border border-border bg-surface p-6">
            <LoadingSkeleton lines={4} />
          </div>
        )}

        {!loading && hasSearched && results.length === 0 && !error && (
          <div className="rounded-lg border border-border bg-surface">
            <EmptyState
              icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
              title="Tiket tidak ditemukan"
              description={`Tidak ada data tiket yang cocok dengan pencarian "${queryText}".`}
            />
          </div>
        )}

        {!loading && results.length > 0 && (
          <section aria-label="Hasil pencarian tiket" className="space-y-4">
            {results.map((r) => {
              const isProcessing = processingTicket === r.noTiket;
              const canCheckin =
                r.statusTiket === "Aktif" && r.statusPemesanan === "Lunas";
              const canBoard = r.statusTiket === "Check-in";
              const hasBoardingPass = ["Check-in", "Digunakan"].includes(
                r.statusTiket
              );

              return (
                <article
                  key={r.idTiket}
                  className="rounded-lg border border-border bg-surface p-4 shadow-sm sm:p-6"
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-primary">
                          {r.noTiket}
                        </span>
                        <span className="text-border" aria-hidden="true">
                          •
                        </span>
                        <span className="text-xs font-medium text-secondary">
                          PNR:{" "}
                          <span className="font-mono font-semibold text-foreground">
                            {r.kodeBooking}
                          </span>
                        </span>
                        <StatusBadge
                          variant={getTicketStatusVariant(r.statusTiket)}
                        >
                          {r.statusTiket}
                        </StatusBadge>
                        <StatusBadge
                          variant={getBookingStatusVariant(r.statusPemesanan)}
                        >
                          {r.statusPemesanan}
                        </StatusBadge>
                      </div>

                      <div>
                        <h2 className="text-lg font-semibold text-foreground">
                          {r.namaLengkap}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-secondary">
                          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                            <PlaneTakeoff
                              className="h-4 w-4 text-primary"
                              aria-hidden="true"
                            />
                            {r.noPenerbangan}
                          </span>
                          <span>
                            {r.asalKode} → {r.tujuanKode}
                          </span>
                          <span>
                            Kursi{" "}
                            <strong className="font-semibold text-foreground">
                              {r.nomorKursi}
                            </strong>
                          </span>
                          <span className="tabular-nums">
                            {formatDateTime(r.waktuBerangkat)}
                          </span>
                        </div>
                      </div>

                      {r.kodeBoardingPass && (
                        <p className="text-xs text-secondary">
                          Kode Boarding Pass:{" "}
                          <span className="font-mono font-semibold text-foreground">
                            {r.kodeBoardingPass}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap lg:justify-end">
                      {canCheckin && (
                        <Button
                          size="lg"
                          onClick={() => handleCheckin(r.noTiket)}
                          isLoading={isProcessing}
                          disabled={processingTicket !== null}
                        >
                          <UserCheck className="h-4 w-4" aria-hidden="true" />
                          Proses Check-in
                        </Button>
                      )}

                      {canBoard && (
                        <Button
                          size="lg"
                          variant="secondary"
                          onClick={() => handleBoard(r.noTiket)}
                          isLoading={isProcessing}
                          disabled={processingTicket !== null}
                        >
                          <CheckCircle2
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                          Tandai Boarding
                        </Button>
                      )}

                      {hasBoardingPass && (
                        <Link
                          href={`/boarding-pass/${r.noTiket}`}
                          className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 text-sm font-medium text-foreground transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                        >
                          Lihat Boarding Pass
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </AppShell>
  );
}
