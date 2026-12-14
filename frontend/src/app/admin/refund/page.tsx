"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Alert,
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  StatusBadge,
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ApiClientError, apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggalWaktuWib } from "@/lib/format";

interface RefundRow {
  idRefund: number;
  noTiket: string;
  kodeBooking: string;
  namaLengkap: string;
  jumlahRefund: number;
  kategoriRefund: string;
  persentasePotongan: number;
  alasan: string;
  tanggalPengajuan: string;
  tanggalDiproses: string | null;
  statusRefund: string;
}

type PendingAction = {
  idRefund: number;
  kodeBooking: string;
  statusRefund: "Disetujui" | "Ditolak" | "Selesai";
};

function getRefundStatusVariant(
  status: string
): "success" | "warning" | "error" | "info" | "neutral" | "primary" {
  switch (status) {
    case "Selesai":
      return "success";
    case "Disetujui":
      return "info";
    case "Menunggu":
      return "warning";
    case "Ditolak":
      return "error";
    default:
      return "neutral";
  }
}

export default function AdminRefundPage() {
  const { token } = useAuth();
  const [refunds, setRefunds] = useState<RefundRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );

  const loadRefunds = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<RefundRow[]>("/refunds", { token });
      setRefunds(data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal memuat daftar refund."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadRefunds();
  }, [loadRefunds]);

  const confirmProcess = async () => {
    if (!token || !pendingAction) return;
    setProcessing(true);
    setError(null);
    setMessage(null);
    try {
      await apiRequest(`/refunds/${pendingAction.idRefund}/process`, {
        method: "PATCH",
        token,
        body: { statusRefund: pendingAction.statusRefund },
      });
      setMessage(
        `Refund #${pendingAction.idRefund} (${pendingAction.kodeBooking}) diperbarui menjadi ${pendingAction.statusRefund}.`
      );
      setPendingAction(null);
      await loadRefunds();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Gagal memproses refund."
      );
      setPendingAction(null);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AppShell requiredRole="ADMIN" title="Persetujuan & Pemrosesan Refund">
      <div className="space-y-6">
        <p className="-mt-3 text-sm text-secondary">
          Tinjau pengajuan refund pelanggan dan perbarui status persetujuan
          sesuai ketentuan yang berlaku.
        </p>

        {error && <ErrorState message={error} onRetry={loadRefunds} />}

        {message && (
          <Alert variant="success" title="Status Refund Diperbarui">
            {message}
          </Alert>
        )}

        {loading && (
          <div className="rounded-lg border border-border bg-surface p-6">
            <LoadingSkeleton lines={5} />
          </div>
        )}

        {!loading && !error && refunds.length === 0 && (
          <div className="rounded-lg border border-border bg-surface">
            <EmptyState
              icon={<RotateCcw className="h-6 w-6" aria-hidden="true" />}
              title="Belum ada pengajuan refund"
              description="Saat ini tidak ada permintaan refund yang perlu diproses."
            />
          </div>
        )}

        {!loading && refunds.length > 0 && (
          <section
            aria-label="Daftar Pengajuan Refund"
            className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wider text-secondary">
                  <tr>
                    <th className="px-4 py-3.5">PNR / Tiket</th>
                    <th className="px-4 py-3.5">Penumpang &amp; Alasan</th>
                    <th className="px-4 py-3.5">Kategori &amp; Potongan</th>
                    <th className="px-4 py-3.5 text-right">Nominal Refund</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {refunds.map((r) => (
                    <tr key={r.idRefund} className="hover:bg-background">
                      <td className="px-4 py-3.5">
                        <p className="font-mono font-semibold text-foreground">
                          {r.kodeBooking}
                        </p>
                        <p className="font-mono text-xs text-secondary">
                          {r.noTiket}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-foreground">
                          {r.namaLengkap}
                        </p>
                        <p className="mt-0.5 max-w-xs text-xs text-secondary">
                          {r.alasan}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-semibold text-foreground">
                          {r.kategoriRefund}
                        </p>
                        <p className="mt-0.5 text-xs text-secondary tabular-nums">
                          Potongan {r.persentasePotongan}%
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-foreground tabular-nums">
                        {formatRupiah(r.jumlahRefund)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          variant={getRefundStatusVariant(r.statusRefund)}
                        >
                          {r.statusRefund}
                        </StatusBadge>
                        <p className="mt-1 text-xs text-secondary tabular-nums">
                          {formatTanggalWaktuWib(r.tanggalPengajuan)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {r.statusRefund === "Menunggu" && (
                            <>
                              <Button
                                size="lg"
                                onClick={() =>
                                  setPendingAction({
                                    idRefund: r.idRefund,
                                    kodeBooking: r.kodeBooking,
                                    statusRefund: "Disetujui",
                                  })
                                }
                              >
                                Setujui
                              </Button>
                              <Button
                                size="lg"
                                variant="destructive"
                                onClick={() =>
                                  setPendingAction({
                                    idRefund: r.idRefund,
                                    kodeBooking: r.kodeBooking,
                                    statusRefund: "Ditolak",
                                  })
                                }
                              >
                                Tolak
                              </Button>
                            </>
                          )}
                          {r.statusRefund === "Disetujui" && (
                            <Button
                              size="lg"
                              variant="primary"
                              className="min-w-[148px] justify-center"
                              onClick={() =>
                                setPendingAction({
                                  idRefund: r.idRefund,
                                  kodeBooking: r.kodeBooking,
                                  statusRefund: "Selesai",
                                })
                              }
                            >
                              <CheckCircle2
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                              Tandai Selesai
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <Dialog
          open={pendingAction !== null}
          onClose={() => {
            if (!processing) setPendingAction(null);
          }}
          title="Konfirmasi Pemrosesan Refund"
          description={
            pendingAction
              ? `Ubah status refund #${pendingAction.idRefund} (${pendingAction.kodeBooking}) menjadi "${pendingAction.statusRefund}"?`
              : undefined
          }
          footer={
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="lg"
                onClick={() => setPendingAction(null)}
                disabled={processing}
              >
                Batal
              </Button>
              <Button
                variant={
                  pendingAction?.statusRefund === "Ditolak"
                    ? "destructive"
                    : "primary"
                }
                size="lg"
                isLoading={processing}
                onClick={() => void confirmProcess()}
              >
                Ya, {pendingAction?.statusRefund}
              </Button>
            </div>
          }
        >
          <p className="text-sm text-secondary">
            Perubahan status akan langsung disimpan ke sistem dan tidak dapat
            dibatalkan secara otomatis.
          </p>
        </Dialog>
      </div>
    </AppShell>
  );
}
