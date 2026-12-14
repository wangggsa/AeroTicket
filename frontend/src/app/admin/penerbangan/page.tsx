"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CalendarClock, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  Alert,
  Button,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  Select,
  StatusBadge,
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ApiClientError, apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggalWaktuWib } from "@/lib/format";

interface Rute {
  idRute: number;
  asalKode: string;
  tujuanKode: string;
}

interface Pesawat {
  idPesawat: number;
  noRegistrasi: string;
  namaMaskapai: string;
  tipePesawat: string;
}

interface KelasKabin {
  idKelas: number;
  namaKelas: string;
}

interface Penerbangan {
  idPenerbangan: number;
  noPenerbangan: string;
  asalKode: string;
  tujuanKode: string;
  namaMaskapai: string;
  waktuBerangkat: string;
  waktuTiba: string;
  status: string;
  terminalKeberangkatan: string | null;
  gateKeberangkatan: string | null;
}

interface Tarif {
  idTarif: number;
  idPenerbangan: number;
  noPenerbangan: string;
  namaKelas: string;
  harga: number;
  kuotaKursi: number;
  bagasiKabinKg: number;
  bagasiTercatatKg: number;
}

interface DeleteTarget {
  label: string;
  endpoint: string;
  successMessage: string;
}

function getFlightStatusVariant(
  status: string
): "success" | "warning" | "error" | "info" | "neutral" | "primary" {
  switch (status) {
    case "Terjadwal":
      return "info";
    case "Boarding":
      return "primary";
    case "Selesai":
    case "Mendarat":
      return "success";
    case "Ditunda":
      return "warning";
    case "Dibatalkan":
      return "error";
    default:
      return "neutral";
  }
}

export default function AdminPenerbanganPage() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [editFlight, setEditFlight] = useState<{
    idPenerbangan: number;
    noPenerbangan: string;
    idRute: string;
    idPesawat: string;
    waktuBerangkat: string;
    waktuTiba: string;
    status: string;
    terminalKeberangkatan: string;
    gateKeberangkatan: string;
  } | null>(null);
  const [editTarif, setEditTarif] = useState<{
    idTarif: number;
    idPenerbangan: string;
    idKelas: string;
    harga: string;
    kuotaKursi: string;
    bagasiKabinKg: string;
    bagasiTercatatKg: string;
  } | null>(null);

  const [rute, setRute] = useState<Rute[]>([]);
  const [pesawat, setPesawat] = useState<Pesawat[]>([]);
  const [kelas, setKelas] = useState<KelasKabin[]>([]);
  const [penerbangan, setPenerbangan] = useState<Penerbangan[]>([]);
  const [tarif, setTarif] = useState<Tarif[]>([]);

  // Form Penerbangan
  const [noPenerbangan, setNoPenerbangan] = useState("");
  const [idRute, setIdRute] = useState("");
  const [idPesawat, setIdPesawat] = useState("");
  const [waktuBerangkat, setWaktuBerangkat] = useState("");
  const [waktuTiba, setWaktuTiba] = useState("");
  const [terminalKeberangkatan, setTerminalKeberangkatan] = useState("");
  const [gateKeberangkatan, setGateKeberangkatan] = useState("");

  // Form Tarif
  const [tarifFlightId, setTarifFlightId] = useState("");
  const [tarifKelasId, setTarifKelasId] = useState("");
  const [harga, setHarga] = useState("");
  const [kuotaKursi, setKuotaKursi] = useState("");
  const [bagasiKabinKg, setBagasiKabinKg] = useState("7");
  const [bagasiTercatatKg, setBagasiTercatatKg] = useState("20");

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [r, p, k, fl, tf] = await Promise.all([
        apiRequest<Rute[]>("/admin/rute", { token }),
        apiRequest<Pesawat[]>("/admin/pesawat", { token }),
        apiRequest<KelasKabin[]>("/admin/kelas-kabin", { token }),
        apiRequest<Penerbangan[]>("/admin/penerbangan", { token }),
        apiRequest<Tarif[]>("/admin/tarif", { token }),
      ]);
      setRute(r);
      setPesawat(p);
      setKelas(k);
      setPenerbangan(fl);
      setTarif(tf);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal memuat data jadwal & tarif."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAction = async (fn: () => Promise<void>, okMsg: string) => {
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await fn();
      setSuccessMsg(okMsg);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Operasi gagal.");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!token || !deleteTarget) return;
    await handleAction(
      () =>
        apiRequest(deleteTarget.endpoint, {
          method: "DELETE",
          token,
        }),
      deleteTarget.successMessage
    );
    setDeleteTarget(null);
  };

  return (
    <AppShell requiredRole="ADMIN" title="Jadwal Penerbangan & Tarif">
      <div className="space-y-8">
        <p className="-mt-3 text-sm text-secondary">
          Atur jadwal keberangkatan armada serta tarif dan kuota kursi untuk
          masing-masing kelas kabin.
        </p>

        {error && <ErrorState message={error} onRetry={loadData} />}
        {successMsg && (
          <Alert variant="success" title="Berhasil">
            {successMsg}
          </Alert>
        )}

        {loading ? (
          <div className="rounded-lg border border-border bg-surface p-6">
            <LoadingSkeleton lines={6} />
          </div>
        ) : (
          <>
            {/* SECTION PENERBANGAN */}
            <section className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAction(async () => {
                    await apiRequest("/admin/penerbangan", {
                      method: "POST",
                      token,
                      body: {
                        noPenerbangan,
                        idRute: Number(idRute),
                        idPesawat: Number(idPesawat),
                        waktuBerangkat,
                        waktuTiba,
                        terminalKeberangkatan:
                          terminalKeberangkatan || undefined,
                        gateKeberangkatan: gateKeberangkatan || undefined,
                      },
                    });
                    setNoPenerbangan("");
                    setWaktuBerangkat("");
                    setWaktuTiba("");
                  }, "Jadwal penerbangan berhasil ditambahkan.");
                }}
                className="rounded-lg border border-border bg-surface p-5 shadow-sm"
              >
                <h2 className="mb-4 text-base font-semibold text-foreground">
                  Tambah Jadwal Penerbangan
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Input
                    label="No. Penerbangan"
                    placeholder="GA-402"
                    required
                    value={noPenerbangan}
                    onChange={(e) =>
                      setNoPenerbangan(e.target.value.toUpperCase())
                    }
                  />
                  <Select
                    label="Rute"
                    required
                    value={idRute}
                    onChange={(e) => setIdRute(e.target.value)}
                  >
                    <option value="">Pilih Rute...</option>
                    {rute.map((r) => (
                      <option key={r.idRute} value={r.idRute}>
                        {r.asalKode} → {r.tujuanKode}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Pesawat"
                    required
                    value={idPesawat}
                    onChange={(e) => setIdPesawat(e.target.value)}
                  >
                    <option value="">Pilih Pesawat...</option>
                    {pesawat.map((p) => (
                      <option key={p.idPesawat} value={p.idPesawat}>
                        {p.noRegistrasi} ({p.namaMaskapai} - {p.tipePesawat})
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Waktu Berangkat"
                    type="datetime-local"
                    required
                    value={waktuBerangkat}
                    onChange={(e) => setWaktuBerangkat(e.target.value)}
                    className="tabular-nums"
                  />
                  <Input
                    label="Waktu Tiba"
                    type="datetime-local"
                    required
                    value={waktuTiba}
                    onChange={(e) => setWaktuTiba(e.target.value)}
                    className="tabular-nums"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Terminal"
                      placeholder="T3"
                      value={terminalKeberangkatan}
                      onChange={(e) => setTerminalKeberangkatan(e.target.value)}
                    />
                    <Input
                      label="Gate"
                      placeholder="G12"
                      value={gateKeberangkatan}
                      onChange={(e) => setGateKeberangkatan(e.target.value)}
                    />
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <Button type="submit" size="lg" isLoading={submitting}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Tambah Jadwal
                  </Button>
                </div>
              </form>

              <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
                {penerbangan.length === 0 ? (
                  <EmptyState
                    icon={
                      <CalendarClock className="h-6 w-6" aria-hidden="true" />
                    }
                    title="Belum ada jadwal penerbangan"
                    description="Tambahkan jadwal penerbangan pertama menggunakan form di atas."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wider text-secondary">
                        <tr>
                          <th className="px-4 py-3.5">No. Penerbangan</th>
                          <th className="px-4 py-3.5">Rute &amp; Maskapai</th>
                          <th className="px-4 py-3.5">Waktu Berangkat</th>
                          <th className="px-4 py-3.5">Terminal / Gate</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-4 py-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {penerbangan.map((f) => (
                          <tr
                            key={f.idPenerbangan}
                            className="hover:bg-background"
                          >
                            <td className="px-4 py-3.5 font-mono font-semibold text-primary">
                              {f.noPenerbangan}
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-medium text-foreground">
                                {f.asalKode} → {f.tujuanKode}
                              </p>
                              <p className="text-xs text-secondary">
                                {f.namaMaskapai}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-secondary tabular-nums">
                              {formatTanggalWaktuWib(f.waktuBerangkat)}
                            </td>
                            <td className="px-4 py-3.5 text-secondary">
                              {f.terminalKeberangkatan || "—"} /{" "}
                              {f.gateKeberangkatan || "—"}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusBadge
                                variant={getFlightStatusVariant(f.status)}
                              >
                                {f.status}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="lg"
                                  aria-label={`Edit jadwal ${f.noPenerbangan}`}
                                  onClick={() => {
                                    const matchedRute = rute.find(
                                      (r) =>
                                        r.asalKode === f.asalKode &&
                                        r.tujuanKode === f.tujuanKode
                                    );
                                    const matchedPesawat = pesawat.find(
                                      (p) => p.namaMaskapai === f.namaMaskapai
                                    );
                                    setEditFlight({
                                      idPenerbangan: f.idPenerbangan,
                                      noPenerbangan: f.noPenerbangan,
                                      idRute: matchedRute
                                        ? String(matchedRute.idRute)
                                        : "",
                                      idPesawat: matchedPesawat
                                        ? String(matchedPesawat.idPesawat)
                                        : "",
                                      waktuBerangkat: f.waktuBerangkat.slice(
                                        0,
                                        16
                                      ),
                                      waktuTiba: f.waktuTiba.slice(0, 16),
                                      status: f.status,
                                      terminalKeberangkatan:
                                        f.terminalKeberangkatan ?? "",
                                      gateKeberangkatan:
                                        f.gateKeberangkatan ?? "",
                                    });
                                  }}
                                >
                                  <Pencil
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="lg"
                                  aria-label={`Hapus jadwal ${f.noPenerbangan}`}
                                  onClick={() =>
                                    setDeleteTarget({
                                      label: `Jadwal ${f.noPenerbangan}`,
                                      endpoint: `/admin/penerbangan/${f.idPenerbangan}`,
                                      successMessage:
                                        "Jadwal penerbangan dihapus.",
                                    })
                                  }
                                  className="text-error hover:bg-error/10 hover:text-error"
                                >
                                  <Trash2
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            {/* SECTION TARIF */}
            <section className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAction(async () => {
                    await apiRequest("/admin/tarif", {
                      method: "POST",
                      token,
                      body: {
                        idPenerbangan: Number(tarifFlightId),
                        idKelas: Number(tarifKelasId),
                        harga: Number(harga),
                        kuotaKursi: Number(kuotaKursi),
                        bagasiKabinKg: Number(bagasiKabinKg),
                        bagasiTercatatKg: Number(bagasiTercatatKg),
                      },
                    });
                    setHarga("");
                    setKuotaKursi("");
                  }, "Tarif penerbangan berhasil ditambahkan.");
                }}
                className="rounded-lg border border-border bg-surface p-5 shadow-sm"
              >
                <h2 className="mb-4 text-base font-semibold text-foreground">
                  Tambah Tarif &amp; Kuota Kelas Kabin
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Select
                    label="Penerbangan"
                    required
                    value={tarifFlightId}
                    onChange={(e) => setTarifFlightId(e.target.value)}
                  >
                    <option value="">Pilih Penerbangan...</option>
                    {penerbangan.map((f) => (
                      <option key={f.idPenerbangan} value={f.idPenerbangan}>
                        {f.noPenerbangan} ({f.asalKode} → {f.tujuanKode})
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Kelas Kabin"
                    required
                    value={tarifKelasId}
                    onChange={(e) => setTarifKelasId(e.target.value)}
                  >
                    <option value="">Pilih Kelas...</option>
                    {kelas.map((k) => (
                      <option key={k.idKelas} value={k.idKelas}>
                        {k.namaKelas}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Harga Tiket (IDR)"
                    type="number"
                    min={0}
                    placeholder="1250000"
                    required
                    value={harga}
                    onChange={(e) => setHarga(e.target.value)}
                    className="tabular-nums"
                  />
                  <Input
                    label="Kuota Kursi"
                    type="number"
                    min={1}
                    placeholder="120"
                    required
                    value={kuotaKursi}
                    onChange={(e) => setKuotaKursi(e.target.value)}
                    className="tabular-nums"
                  />
                  <Input
                    label="Bagasi Kabin (kg)"
                    type="number"
                    min={0}
                    required
                    value={bagasiKabinKg}
                    onChange={(e) => setBagasiKabinKg(e.target.value)}
                    className="tabular-nums"
                  />
                  <Input
                    label="Bagasi Tercatat (kg)"
                    type="number"
                    min={0}
                    required
                    value={bagasiTercatatKg}
                    onChange={(e) => setBagasiTercatatKg(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
                <div className="mt-4 flex justify-end">
                  <Button type="submit" size="lg" isLoading={submitting}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Tambah Tarif
                  </Button>
                </div>
              </form>

              <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
                {tarif.length === 0 ? (
                  <EmptyState
                    icon={<Tag className="h-6 w-6" aria-hidden="true" />}
                    title="Belum ada data tarif"
                    description="Tambahkan tarif untuk jadwal penerbangan menggunakan form di atas."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wider text-secondary">
                        <tr>
                          <th className="px-4 py-3.5">Penerbangan</th>
                          <th className="px-4 py-3.5">Kelas Kabin</th>
                          <th className="px-4 py-3.5 text-right">Harga</th>
                          <th className="px-4 py-3.5 text-right">Kuota</th>
                          <th className="px-4 py-3.5 text-right">Bagasi</th>
                          <th className="px-4 py-3.5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {tarif.map((t) => (
                          <tr key={t.idTarif} className="hover:bg-background">
                            <td className="px-4 py-3.5 font-mono font-semibold text-primary">
                              {t.noPenerbangan}
                            </td>
                            <td className="px-4 py-3.5 font-medium text-foreground">
                              {t.namaKelas}
                            </td>
                            <td className="px-4 py-3.5 text-right font-semibold text-foreground tabular-nums">
                              {formatRupiah(t.harga)}
                            </td>
                            <td className="px-4 py-3.5 text-right text-secondary tabular-nums">
                              {t.kuotaKursi} kursi
                            </td>
                            <td className="px-4 py-3.5 text-right text-secondary tabular-nums">
                              {t.bagasiKabinKg}kg / {t.bagasiTercatatKg}kg
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="lg"
                                  aria-label={`Edit tarif ${t.noPenerbangan} ${t.namaKelas}`}
                                  onClick={() => {
                                    const matchedKelas = kelas.find(
                                      (k) => k.namaKelas === t.namaKelas
                                    );
                                    setEditTarif({
                                      idTarif: t.idTarif,
                                      idPenerbangan: String(t.idPenerbangan),
                                      idKelas: matchedKelas
                                        ? String(matchedKelas.idKelas)
                                        : "",
                                      harga: String(t.harga),
                                      kuotaKursi: String(t.kuotaKursi),
                                      bagasiKabinKg: String(t.bagasiKabinKg),
                                      bagasiTercatatKg: String(
                                        t.bagasiTercatatKg
                                      ),
                                    });
                                  }}
                                >
                                  <Pencil
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="lg"
                                  aria-label={`Hapus tarif ${t.noPenerbangan} ${t.namaKelas}`}
                                  onClick={() =>
                                    setDeleteTarget({
                                      label: `Tarif ${t.noPenerbangan} (${t.namaKelas})`,
                                      endpoint: `/admin/tarif/${t.idTarif}`,
                                      successMessage: "Tarif dihapus.",
                                    })
                                  }
                                  className="text-error hover:bg-error/10 hover:text-error"
                                >
                                  <Trash2
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        <Dialog
          open={editFlight !== null}
          onClose={() => {
            if (!submitting) setEditFlight(null);
          }}
          title="Edit Jadwal Penerbangan"
        >
          {editFlight && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  new Date(editFlight.waktuTiba) <=
                  new Date(editFlight.waktuBerangkat)
                ) {
                  setError(
                    "Waktu tiba harus lebih besar daripada waktu berangkat."
                  );
                  return;
                }
                void handleAction(async () => {
                  await apiRequest(
                    `/admin/penerbangan/${editFlight.idPenerbangan}`,
                    {
                      method: "PUT",
                      token,
                      body: {
                        noPenerbangan: editFlight.noPenerbangan,
                        idRute: Number(editFlight.idRute),
                        idPesawat: Number(editFlight.idPesawat),
                        waktuBerangkat: editFlight.waktuBerangkat,
                        waktuTiba: editFlight.waktuTiba,
                        status: editFlight.status,
                        terminalKeberangkatan:
                          editFlight.terminalKeberangkatan || null,
                        gateKeberangkatan:
                          editFlight.gateKeberangkatan || null,
                      },
                    }
                  );
                  setEditFlight(null);
                }, "Jadwal penerbangan berhasil diperbarui.");
              }}
              className="space-y-4"
            >
              <Input
                label="No. Penerbangan"
                required
                value={editFlight.noPenerbangan}
                onChange={(e) =>
                  setEditFlight({
                    ...editFlight,
                    noPenerbangan: e.target.value.toUpperCase(),
                  })
                }
              />
              <Select
                label="Rute"
                required
                value={editFlight.idRute}
                onChange={(e) =>
                  setEditFlight({ ...editFlight, idRute: e.target.value })
                }
              >
                <option value="">Pilih Rute...</option>
                {rute.map((r) => (
                  <option key={r.idRute} value={r.idRute}>
                    {r.asalKode} → {r.tujuanKode}
                  </option>
                ))}
              </Select>
              <Select
                label="Pesawat"
                required
                value={editFlight.idPesawat}
                onChange={(e) =>
                  setEditFlight({ ...editFlight, idPesawat: e.target.value })
                }
              >
                <option value="">Pilih Pesawat...</option>
                {pesawat.map((p) => (
                  <option key={p.idPesawat} value={p.idPesawat}>
                    {p.noRegistrasi} ({p.namaMaskapai} - {p.tipePesawat})
                  </option>
                ))}
              </Select>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Waktu Berangkat"
                  type="datetime-local"
                  required
                  value={editFlight.waktuBerangkat}
                  onChange={(e) =>
                    setEditFlight({
                      ...editFlight,
                      waktuBerangkat: e.target.value,
                    })
                  }
                />
                <Input
                  label="Waktu Tiba"
                  type="datetime-local"
                  required
                  value={editFlight.waktuTiba}
                  onChange={(e) =>
                    setEditFlight({ ...editFlight, waktuTiba: e.target.value })
                  }
                />
              </div>
              <Select
                label="Status Penerbangan"
                value={editFlight.status}
                onChange={(e) =>
                  setEditFlight({ ...editFlight, status: e.target.value })
                }
              >
                <option value="Terjadwal">Terjadwal</option>
                <option value="Tertunda">Tertunda</option>
                <option value="Berangkat">Berangkat</option>
                <option value="Tiba">Tiba</option>
                <option value="Dibatalkan">Dibatalkan</option>
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Terminal"
                  value={editFlight.terminalKeberangkatan}
                  onChange={(e) =>
                    setEditFlight({
                      ...editFlight,
                      terminalKeberangkatan: e.target.value,
                    })
                  }
                />
                <Input
                  label="Gate"
                  value={editFlight.gateKeberangkatan}
                  onChange={(e) =>
                    setEditFlight({
                      ...editFlight,
                      gateKeberangkatan: e.target.value,
                    })
                  }
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setEditFlight(null)}
                  disabled={submitting}
                >
                  Batal
                </Button>
                <Button type="submit" size="lg" isLoading={submitting}>
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          )}
        </Dialog>

        <Dialog
          open={editTarif !== null}
          onClose={() => {
            if (!submitting) setEditTarif(null);
          }}
          title="Edit Tarif & Kuota"
        >
          {editTarif && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAction(async () => {
                  await apiRequest(`/admin/tarif/${editTarif.idTarif}`, {
                    method: "PUT",
                    token,
                    body: {
                      idPenerbangan: Number(editTarif.idPenerbangan),
                      idKelas: Number(editTarif.idKelas),
                      harga: Number(editTarif.harga),
                      kuotaKursi: Number(editTarif.kuotaKursi),
                      bagasiKabinKg: Number(editTarif.bagasiKabinKg),
                      bagasiTercatatKg: Number(editTarif.bagasiTercatatKg),
                    },
                  });
                  setEditTarif(null);
                }, "Tarif penerbangan berhasil diperbarui.");
              }}
              className="space-y-4"
            >
              <Select
                label="Penerbangan"
                required
                value={editTarif.idPenerbangan}
                onChange={(e) =>
                  setEditTarif({ ...editTarif, idPenerbangan: e.target.value })
                }
              >
                <option value="">Pilih Penerbangan...</option>
                {penerbangan.map((f) => (
                  <option key={f.idPenerbangan} value={f.idPenerbangan}>
                    {f.noPenerbangan} ({f.asalKode} → {f.tujuanKode})
                  </option>
                ))}
              </Select>
              <Select
                label="Kelas Kabin"
                required
                value={editTarif.idKelas}
                onChange={(e) =>
                  setEditTarif({ ...editTarif, idKelas: e.target.value })
                }
              >
                <option value="">Pilih Kelas...</option>
                {kelas.map((k) => (
                  <option key={k.idKelas} value={k.idKelas}>
                    {k.namaKelas}
                  </option>
                ))}
              </Select>
              <Input
                label="Harga Tiket (IDR)"
                type="number"
                min={0}
                required
                value={editTarif.harga}
                onChange={(e) =>
                  setEditTarif({ ...editTarif, harga: e.target.value })
                }
              />
              <Input
                label="Kuota Kursi"
                type="number"
                min={0}
                required
                value={editTarif.kuotaKursi}
                onChange={(e) =>
                  setEditTarif({ ...editTarif, kuotaKursi: e.target.value })
                }
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Bagasi Kabin (kg)"
                  type="number"
                  min={0}
                  required
                  value={editTarif.bagasiKabinKg}
                  onChange={(e) =>
                    setEditTarif({
                      ...editTarif,
                      bagasiKabinKg: e.target.value,
                    })
                  }
                />
                <Input
                  label="Bagasi Tercatat (kg)"
                  type="number"
                  min={0}
                  required
                  value={editTarif.bagasiTercatatKg}
                  onChange={(e) =>
                    setEditTarif({
                      ...editTarif,
                      bagasiTercatatKg: e.target.value,
                    })
                  }
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setEditTarif(null)}
                  disabled={submitting}
                >
                  Batal
                </Button>
                <Button type="submit" size="lg" isLoading={submitting}>
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          )}
        </Dialog>

        <Dialog
          open={deleteTarget !== null}
          onClose={() => {
            if (!submitting) setDeleteTarget(null);
          }}
          title="Konfirmasi Penghapusan"
          description={
            deleteTarget
              ? `Apakah Anda yakin ingin menghapus ${deleteTarget.label}?`
              : undefined
          }
          footer={
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="lg"
                onClick={() => setDeleteTarget(null)}
                disabled={submitting}
              >
                Batal
              </Button>
              <Button
                variant="destructive"
                size="lg"
                isLoading={submitting}
                onClick={() => void confirmDelete()}
              >
                Ya, Hapus
              </Button>
            </div>
          }
        >
          <p className="text-sm text-secondary">
            Data yang sudah dihapus tidak dapat dikembalikan.
          </p>
        </Dialog>
      </div>
    </AppShell>
  );
}
