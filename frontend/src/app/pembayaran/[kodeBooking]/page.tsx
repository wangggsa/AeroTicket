"use client";

import { AppShell } from "@/components/layout/AppShell";
import {
  Alert,
  Button,
  Dialog,
  ErrorState,
  Input,
  LoadingSkeleton,
  Select,
  StatusBadge,
  type StatusBadgeVariant,
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ApiClientError, apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggalWaktuWib } from "@/lib/format";
import { CreditCard } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useCallback, useEffect, useState } from "react";

interface BookingDetail {
  idPemesanan: number;
  kodeBooking: string;
  tanggalPesan: string;
  status: string;
  totalTagihan: number;
  tiket: Array<{
    idTiket: number;
    noTiket: string;
    hargaAkhir: number;
    statusTiket: string;
    kodeBoardingPass: string | null;
    namaLengkap: string;
    nomorKursi: string;
    noPenerbangan: string;
    waktuBerangkat: string;
    asalKode: string;
    tujuanKode: string;
  }>;
  pembayaran: Array<{
    idPembayaran: number;
    metode: string;
    jumlah: number;
    waktuBayar: string;
    status: string;
  }>;
}

function getStatusVariant(status: string): StatusBadgeVariant {
  if (["Lunas", "Berhasil", "Aktif", "Check-in", "Digunakan"].includes(status)) return "success";
  if (["Menunggu"].includes(status)) return "warning";
  return "error";
}

export default function PembayaranPage() {
  const params = useParams<{ kodeBooking: string }>();
  const { token } = useAuth();
  const [detail, setDetail] = useState<BookingDetail | null>(null);
  const [metode, setMetode] = useState("Virtual Account");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Dialog pembatalan tiket
  const [cancelTicketNo, setCancelTicketNo] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("Perubahan rencana perjalanan");
  const [cancelReasonError, setCancelReasonError] = useState<string | undefined>(undefined);

  const loadDetail = useCallback(async () => {
    if (!token || !params.kodeBooking) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await apiRequest<BookingDetail>(`/bookings/${params.kodeBooking}`, { token });
      setDetail(data);
    } catch (err) {
      setLoadError(err instanceof ApiClientError ? err.message : "Gagal memuat detail pemesanan.");
    } finally {
      setLoading(false);
    }
  }, [token, params.kodeBooking]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handlePay = async (hasil: "Berhasil" | "Gagal") => {
    if (!token || !detail) return;
    setActionError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      await apiRequest("/payments/simulate", {
        method: "POST",
        token,
        body: { kodeBooking: detail.kodeBooking, metode, hasil },
      });
      setMessage(
        hasil === "Berhasil"
          ? "Pembayaran simulasi berhasil! Tiket Anda kini Aktif."
          : "Simulasi pembayaran gagal. Anda dapat mencoba membayar ulang."
      );
      await loadDetail();
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Gagal memproses pembayaran.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOnlineCheckin = async (noTiket: string) => {
    if (!token) return;
    setActionError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ kodeBoardingPass: string }>("/checkin", {
        method: "POST",
        token,
        body: { noTiket },
      });
      setMessage(`Check-in berhasil! Kode Boarding Pass: ${res.kodeBoardingPass}`);
      await loadDetail();
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Check-in gagal.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!token || !cancelTicketNo) return;
    if (cancelReason.trim().length < 5) {
      setCancelReasonError("Alasan pembatalan minimal 5 karakter.");
      return;
    }

    setCancelReasonError(undefined);
    setActionError(null);
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        refund: { jumlahRefund: number; persentasePotongan: number } | null;
      }>("/refunds/cancel", {
        method: "POST",
        token,
        body: { noTiket: cancelTicketNo, alasan: cancelReason.trim() },
      });
      setCancelTicketNo(null);
      setMessage(
        res.refund
          ? `Tiket dibatalkan. Pengajuan refund sebesar ${formatRupiah(res.refund.jumlahRefund)} (potongan ${res.refund.persentasePotongan}%) dikirim ke Admin.`
          : "Tiket berhasil dibatalkan."
      );
      await loadDetail();
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : "Gagal membatalkan tiket.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell requiredRole="PELANGGAN" title={`Detail & Pembayaran (${params.kodeBooking})`}>
      <div className="space-y-6">
        {actionError && (
          <Alert variant="error" title="Operasi Gagal">
            {actionError}
          </Alert>
        )}
        {message && (
          <Alert variant="success" title="Berhasil">
            {message}
          </Alert>
        )}

        {loadError ? (
          <ErrorState message={loadError} onRetry={loadDetail} />
        ) : loading || !detail ? (
          <div className="space-y-4">
            <LoadingSkeleton lines={3} />
            <LoadingSkeleton lines={4} />
          </div>
        ) : (
          <>
            <section className="rounded-card border border-border bg-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium uppercase tracking-[0.02em] text-secondary">
                  Kode Booking (PNR)
                </p>
                <div className="flex items-center gap-3">
                  <p className="font-mono text-2xl font-bold text-primary">{detail.kodeBooking}</p>
                  <StatusBadge variant={getStatusVariant(detail.status)}>
                    {detail.status}
                  </StatusBadge>
                </div>
                <p className="text-xs text-secondary tabular-nums">
                  Tanggal Pesan: {formatTanggalWaktuWib(detail.tanggalPesan)}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs font-medium text-secondary">Total Tagihan</p>
                <p className="text-2xl font-bold text-foreground tabular-nums">
                  {formatRupiah(detail.totalTagihan)}
                </p>
              </div>
            </section>

            {detail.status === "Menunggu" && (
              <section className="rounded-card border border-primary-border bg-surface p-6 space-y-4">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <CreditCard className="h-5 w-5 text-primary" aria-hidden="true" />
                  <span>Simulasi Pembayaran Akademik (Bukan Transaksi Nyata)</span>
                </div>
                <p className="text-sm text-secondary">
                  Pilih metode pembayaran dan simulasikan hasil transaksi untuk menguji alur
                  pembayaran serta retry.
                </p>
                <div className="max-w-xs">
                  <Select
                    label="Metode Pembayaran"
                    value={metode}
                    onChange={(e) => setMetode(e.target.value)}
                  >
                    <option value="Virtual Account">Virtual Account</option>
                    <option value="Transfer">Transfer Bank</option>
                    <option value="Kartu Kredit">Kartu Kredit</option>
                    <option value="E-Wallet">E-Wallet</option>
                  </Select>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="primary"
                    size="lg"
                    isLoading={submitting}
                    onClick={() => handlePay("Berhasil")}
                  >
                    Simulasikan Bayar Berhasil
                  </Button>
                  <Button
                    variant="destructive"
                    size="lg"
                    isLoading={submitting}
                    onClick={() => handlePay("Gagal")}
                  >
                    Simulasikan Gagal (Uji Retry)
                  </Button>
                </div>
              </section>
            )}

            <section className="rounded-card border border-border bg-surface p-6 space-y-4">
              <h2 className="text-lg font-semibold text-foreground">Daftar Tiket</h2>
              <div className="space-y-3">
                {detail.tiket.map((t) => (
                  <div
                    key={t.idTiket}
                    className="rounded-control border border-border bg-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">
                        {t.namaLengkap} • Kursi {t.nomorKursi}
                      </p>
                      <p className="text-xs text-secondary tabular-nums">
                        {t.noPenerbangan} ({t.asalKode} → {t.tujuanKode}) •{" "}
                        {formatTanggalWaktuWib(t.waktuBerangkat)} • No Tiket: {t.noTiket}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge variant={getStatusVariant(t.statusTiket)}>
                        {t.statusTiket}
                      </StatusBadge>
                      {detail.status === "Lunas" && t.statusTiket === "Aktif" && (
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={submitting}
                          onClick={() => handleOnlineCheckin(t.noTiket)}
                        >
                          Check-in Online
                        </Button>
                      )}
                      {["Aktif", "Menunggu"].includes(t.statusTiket) && (
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={submitting}
                          onClick={() => {
                            setCancelTicketNo(t.noTiket);
                            setCancelReason("Perubahan rencana perjalanan");
                            setCancelReasonError(undefined);
                          }}
                        >
                          Batalkan
                        </Button>
                      )}
                      {["Check-in", "Digunakan"].includes(t.statusTiket) && (
                        <Link href={`/boarding-pass/${t.noTiket}`}>
                          <Button variant="outline" size="sm">
                            Boarding Pass
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>

      <Dialog
        open={cancelTicketNo !== null}
        onClose={() => setCancelTicketNo(null)}
        title="Batalkan Tiket"
        description="Tiket yang dibatalkan akan melepaskan kursi kembali ke stok. Jika pemesanan sudah Lunas, pengajuan refund akan dikirim ke Admin."
        footer={
          <>
            <Button variant="secondary" size="md" onClick={() => setCancelTicketNo(null)}>
              Batal
            </Button>
            <Button
              variant="destructive"
              size="md"
              isLoading={submitting}
              onClick={handleConfirmCancel}
            >
              Konfirmasi Pembatalan
            </Button>
          </>
        }
      >
        <Input
          label="Alasan Pembatalan"
          value={cancelReason}
          onChange={(e) => {
            setCancelReason(e.target.value);
            setCancelReasonError(undefined);
          }}
          error={cancelReasonError}
          placeholder="Minimal 5 karakter"
          required
        />
      </Dialog>
    </AppShell>
  );
}
