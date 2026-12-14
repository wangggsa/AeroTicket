"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Briefcase,
  Building2,
  MapPin,
  Pencil,
  Plane,
  Plus,
  Route,
  Trash2,
} from "lucide-react";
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
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ApiClientError, apiRequest } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/cn";

type TabKey = "bandara" | "maskapai" | "pesawat" | "rute" | "layanan";

interface Bandara {
  idBandara: number;
  kodeIata: string;
  namaBandara: string;
  kota: string;
  negara: string;
}

interface Maskapai {
  idMaskapai: number;
  kodeIata: string;
  namaMaskapai: string;
  negaraAsal: string;
}

interface Pesawat {
  idPesawat: number;
  idMaskapai: number;
  namaMaskapai?: string;
  noRegistrasi: string;
  tipePesawat: string;
  kapasitas: number;
}

interface Rute {
  idRute: number;
  asalKode?: string;
  tujuanKode?: string;
  jarakKm: number | null;
}

interface Layanan {
  idLayanan: number;
  namaLayanan: string;
  harga: number;
  kategoriLayanan: string;
  beratKg: number | null;
}

interface DeleteTarget {
  label: string;
  endpoint: string;
  successMessage: string;
}

const TABS: { key: TabKey; label: string; icon: React.ElementType }[] = [
  { key: "bandara", label: "Bandara", icon: MapPin },
  { key: "maskapai", label: "Maskapai", icon: Building2 },
  { key: "pesawat", label: "Pesawat", icon: Plane },
  { key: "rute", label: "Rute", icon: Route },
  { key: "layanan", label: "Layanan Tambahan", icon: Briefcase },
];

export default function AdminMasterPage() {
  const { token } = useAuth();
  const [tab, setTab] = useState<TabKey>("bandara");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [editModal, setEditModal] = useState<{
    type: TabKey;
    id: number;
  } | null>(null);
  const [editBandara, setEditBandara] = useState({
    kodeIata: "",
    namaBandara: "",
    kota: "",
    negara: "",
  });
  const [editMaskapai, setEditMaskapai] = useState({
    kodeIata: "",
    namaMaskapai: "",
    negaraAsal: "",
  });
  const [editPesawat, setEditPesawat] = useState({
    idMaskapai: "",
    noRegistrasi: "",
    tipePesawat: "",
    kapasitas: "",
  });
  const [editRute, setEditRute] = useState({
    idBandaraAsal: "",
    idBandaraTujuan: "",
    jarakKm: "",
  });
  const [editLayanan, setEditLayanan] = useState({
    namaLayanan: "",
    harga: "",
    kategoriLayanan: "MAKANAN",
    beratKg: "",
  });

  const [bandara, setBandara] = useState<Bandara[]>([]);
  const [maskapai, setMaskapai] = useState<Maskapai[]>([]);
  const [pesawat, setPesawat] = useState<Pesawat[]>([]);
  const [rute, setRute] = useState<Rute[]>([]);
  const [layanan, setLayanan] = useState<Layanan[]>([]);

  // Form states
  const [kodeBandara, setKodeBandara] = useState("");
  const [namaBandara, setNamaBandara] = useState("");
  const [kota, setKota] = useState("");
  const [negara, setNegara] = useState("Indonesia");

  const [kodeMaskapai, setKodeMaskapai] = useState("");
  const [namaMaskapai, setNamaMaskapai] = useState("");
  const [negaraAsal, setNegaraAsal] = useState("Indonesia");

  const [idMaskapai, setIdMaskapai] = useState("");
  const [noRegistrasi, setNoRegistrasi] = useState("");
  const [tipePesawat, setTipePesawat] = useState("");
  const [kapasitas, setKapasitas] = useState("180");

  const [idAsal, setIdAsal] = useState("");
  const [idTujuan, setIdTujuan] = useState("");
  const [jarakKm, setJarakKm] = useState("");

  const [namaLayanan, setNamaLayanan] = useState("");
  const [hargaLayanan, setHargaLayanan] = useState("");
  const [kategoriLayanan, setKategoriLayanan] = useState("MAKANAN");
  const [beratKg, setBeratKg] = useState("");

  const loadAll = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [b, m, p, r, l] = await Promise.all([
        apiRequest<Bandara[]>("/admin/bandara", { token }),
        apiRequest<Maskapai[]>("/admin/maskapai", { token }),
        apiRequest<Pesawat[]>("/admin/pesawat", { token }),
        apiRequest<Rute[]>("/admin/rute", { token }),
        apiRequest<Layanan[]>("/admin/layanan-tambahan", { token }),
      ]);
      setBandara(b);
      setMaskapai(m);
      setPesawat(p);
      setRute(r);
      setLayanan(l);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal memuat data master."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleAction = async (fn: () => Promise<void>, okMsg: string) => {
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await fn();
      setSuccessMsg(okMsg);
      await loadAll();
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
    <AppShell requiredRole="ADMIN" title="Kelola Data Master">
      <div className="space-y-6">
        <p className="-mt-3 text-sm text-secondary">
          Tambah dan kelola bandara, maskapai, armada pesawat, rute, serta
          layanan tambahan.
        </p>

        <nav
          aria-label="Kategori Data Master"
          className="flex gap-1 overflow-x-auto border-b border-border"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={cn(
                  "inline-flex h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  active
                    ? "border-primary text-primary"
                    : "border-transparent text-secondary hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </nav>

        {error && <ErrorState message={error} onRetry={loadAll} />}
        {successMsg && (
          <Alert variant="success" title="Berhasil">
            {successMsg}
          </Alert>
        )}

        {loading ? (
          <div className="rounded-lg border border-border bg-surface p-6">
            <LoadingSkeleton lines={5} />
          </div>
        ) : (
          <>
            {tab === "bandara" && (
              <div className="space-y-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAction(async () => {
                      await apiRequest("/admin/bandara", {
                        method: "POST",
                        token,
                        body: {
                          kodeIata: kodeBandara,
                          namaBandara,
                          kota,
                          negara,
                        },
                      });
                      setKodeBandara("");
                      setNamaBandara("");
                      setKota("");
                    }, "Bandara berhasil ditambahkan.");
                  }}
                  className="rounded-lg border border-border bg-surface p-5 shadow-sm"
                >
                  <h2 className="mb-4 text-base font-semibold text-foreground">
                    Tambah Bandara Baru
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Input
                      label="Kode IATA (3 huruf)"
                      placeholder="CGK"
                      maxLength={3}
                      required
                      value={kodeBandara}
                      onChange={(e) =>
                        setKodeBandara(e.target.value.toUpperCase())
                      }
                    />
                    <Input
                      label="Nama Bandara"
                      placeholder="Soekarno-Hatta"
                      required
                      value={namaBandara}
                      onChange={(e) => setNamaBandara(e.target.value)}
                    />
                    <Input
                      label="Kota"
                      placeholder="Tangerang"
                      required
                      value={kota}
                      onChange={(e) => setKota(e.target.value)}
                    />
                    <Input
                      label="Negara"
                      placeholder="Indonesia"
                      required
                      value={negara}
                      onChange={(e) => setNegara(e.target.value)}
                    />
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button type="submit" size="lg" isLoading={submitting}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Tambah Bandara
                    </Button>
                  </div>
                </form>

                <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
                  {bandara.length === 0 ? (
                    <EmptyState
                      icon={<MapPin className="h-6 w-6" aria-hidden="true" />}
                      title="Belum ada data bandara"
                      description="Tambahkan bandara pertama menggunakan form di atas."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-border bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wider text-secondary">
                          <tr>
                            <th className="px-4 py-3.5">Kode</th>
                            <th className="px-4 py-3.5">Nama Bandara</th>
                            <th className="px-4 py-3.5">Kota / Negara</th>
                            <th className="px-4 py-3.5 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {bandara.map((b) => (
                            <tr
                              key={b.idBandara}
                              className="hover:bg-background"
                            >
                              <td className="px-4 py-3.5 font-mono font-semibold text-primary">
                                {b.kodeIata}
                              </td>
                              <td className="px-4 py-3.5 font-medium text-foreground">
                                {b.namaBandara}
                              </td>
                              <td className="px-4 py-3.5 text-secondary">
                                {b.kota}, {b.negara}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="lg"
                                    aria-label={`Edit bandara ${b.kodeIata}`}
                                    onClick={() => {
                                      setEditBandara({
                                        kodeIata: b.kodeIata,
                                        namaBandara: b.namaBandara,
                                        kota: b.kota,
                                        negara: b.negara,
                                      });
                                      setEditModal({
                                        type: "bandara",
                                        id: b.idBandara,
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
                                    aria-label={`Hapus bandara ${b.kodeIata}`}
                                    onClick={() =>
                                      setDeleteTarget({
                                        label: `Bandara ${b.kodeIata} (${b.namaBandara})`,
                                        endpoint: `/admin/bandara/${b.idBandara}`,
                                        successMessage: "Bandara dihapus.",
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
                </section>
              </div>
            )}

            {tab === "maskapai" && (
              <div className="space-y-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAction(async () => {
                      await apiRequest("/admin/maskapai", {
                        method: "POST",
                        token,
                        body: {
                          kodeIata: kodeMaskapai,
                          namaMaskapai,
                          negaraAsal,
                        },
                      });
                      setKodeMaskapai("");
                      setNamaMaskapai("");
                    }, "Maskapai berhasil ditambahkan.");
                  }}
                  className="rounded-lg border border-border bg-surface p-5 shadow-sm"
                >
                  <h2 className="mb-4 text-base font-semibold text-foreground">
                    Tambah Maskapai Baru
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Input
                      label="Kode IATA (2 huruf)"
                      placeholder="GA"
                      maxLength={3}
                      required
                      value={kodeMaskapai}
                      onChange={(e) =>
                        setKodeMaskapai(e.target.value.toUpperCase())
                      }
                    />
                    <Input
                      label="Nama Maskapai"
                      placeholder="Garuda Indonesia"
                      required
                      value={namaMaskapai}
                      onChange={(e) => setNamaMaskapai(e.target.value)}
                    />
                    <Input
                      label="Negara Asal"
                      placeholder="Indonesia"
                      required
                      value={negaraAsal}
                      onChange={(e) => setNegaraAsal(e.target.value)}
                    />
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button type="submit" size="lg" isLoading={submitting}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Tambah Maskapai
                    </Button>
                  </div>
                </form>

                <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
                  {maskapai.length === 0 ? (
                    <EmptyState
                      icon={
                        <Building2 className="h-6 w-6" aria-hidden="true" />
                      }
                      title="Belum ada data maskapai"
                      description="Tambahkan maskapai pertama menggunakan form di atas."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-border bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wider text-secondary">
                          <tr>
                            <th className="px-4 py-3.5">Kode</th>
                            <th className="px-4 py-3.5">Nama Maskapai</th>
                            <th className="px-4 py-3.5">Negara Asal</th>
                            <th className="px-4 py-3.5 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {maskapai.map((m) => (
                            <tr
                              key={m.idMaskapai}
                              className="hover:bg-background"
                            >
                              <td className="px-4 py-3.5 font-mono font-semibold text-primary">
                                {m.kodeIata}
                              </td>
                              <td className="px-4 py-3.5 font-medium text-foreground">
                                {m.namaMaskapai}
                              </td>
                              <td className="px-4 py-3.5 text-secondary">
                                {m.negaraAsal}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="lg"
                                    aria-label={`Edit maskapai ${m.namaMaskapai}`}
                                    onClick={() => {
                                      setEditMaskapai({
                                        kodeIata: m.kodeIata,
                                        namaMaskapai: m.namaMaskapai,
                                        negaraAsal: m.negaraAsal,
                                      });
                                      setEditModal({
                                        type: "maskapai",
                                        id: m.idMaskapai,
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
                                    aria-label={`Hapus maskapai ${m.namaMaskapai}`}
                                    onClick={() =>
                                      setDeleteTarget({
                                        label: `Maskapai ${m.namaMaskapai}`,
                                        endpoint: `/admin/maskapai/${m.idMaskapai}`,
                                        successMessage: "Maskapai dihapus.",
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
                </section>
              </div>
            )}

            {tab === "pesawat" && (
              <div className="space-y-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAction(async () => {
                      await apiRequest("/admin/pesawat", {
                        method: "POST",
                        token,
                        body: {
                          idMaskapai,
                          noRegistrasi,
                          tipePesawat,
                          kapasitas,
                        },
                      });
                      setNoRegistrasi("");
                      setTipePesawat("");
                    }, "Pesawat berhasil ditambahkan.");
                  }}
                  className="rounded-lg border border-border bg-surface p-5 shadow-sm"
                >
                  <h2 className="mb-4 text-base font-semibold text-foreground">
                    Tambah Armada Pesawat
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Select
                      label="Maskapai"
                      required
                      value={idMaskapai}
                      onChange={(e) => setIdMaskapai(e.target.value)}
                    >
                      <option value="">Pilih Maskapai...</option>
                      {maskapai.map((m) => (
                        <option key={m.idMaskapai} value={m.idMaskapai}>
                          {m.namaMaskapai}
                        </option>
                      ))}
                    </Select>
                    <Input
                      label="No. Registrasi"
                      placeholder="PK-GIA"
                      required
                      value={noRegistrasi}
                      onChange={(e) =>
                        setNoRegistrasi(e.target.value.toUpperCase())
                      }
                    />
                    <Input
                      label="Tipe Pesawat"
                      placeholder="Boeing 737-800"
                      required
                      value={tipePesawat}
                      onChange={(e) => setTipePesawat(e.target.value)}
                    />
                    <Input
                      label="Kapasitas Kursi"
                      type="number"
                      min={1}
                      required
                      value={kapasitas}
                      onChange={(e) => setKapasitas(e.target.value)}
                      className="tabular-nums"
                    />
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button type="submit" size="lg" isLoading={submitting}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Tambah Pesawat
                    </Button>
                  </div>
                </form>

                <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
                  {pesawat.length === 0 ? (
                    <EmptyState
                      icon={<Plane className="h-6 w-6" aria-hidden="true" />}
                      title="Belum ada data pesawat"
                      description="Tambahkan armada pesawat pertama menggunakan form di atas."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-border bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wider text-secondary">
                          <tr>
                            <th className="px-4 py-3.5">No. Registrasi</th>
                            <th className="px-4 py-3.5">Maskapai</th>
                            <th className="px-4 py-3.5">Tipe Pesawat</th>
                            <th className="px-4 py-3.5 text-right">
                              Kapasitas
                            </th>
                            <th className="px-4 py-3.5 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {pesawat.map((p) => (
                            <tr
                              key={p.idPesawat}
                              className="hover:bg-background"
                            >
                              <td className="px-4 py-3.5 font-mono font-semibold text-primary">
                                {p.noRegistrasi}
                              </td>
                              <td className="px-4 py-3.5 font-medium text-foreground">
                                {p.namaMaskapai ?? `#${p.idMaskapai}`}
                              </td>
                              <td className="px-4 py-3.5 text-secondary">
                                {p.tipePesawat}
                              </td>
                              <td className="px-4 py-3.5 text-right font-medium text-foreground tabular-nums">
                                {p.kapasitas} kursi
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="lg"
                                    aria-label={`Edit pesawat ${p.noRegistrasi}`}
                                    onClick={() => {
                                      setEditPesawat({
                                        idMaskapai: String(p.idMaskapai),
                                        noRegistrasi: p.noRegistrasi,
                                        tipePesawat: p.tipePesawat,
                                        kapasitas: String(p.kapasitas),
                                      });
                                      setEditModal({
                                        type: "pesawat",
                                        id: p.idPesawat,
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
                                    aria-label={`Hapus pesawat ${p.noRegistrasi}`}
                                    onClick={() =>
                                      setDeleteTarget({
                                        label: `Pesawat ${p.noRegistrasi}`,
                                        endpoint: `/admin/pesawat/${p.idPesawat}`,
                                        successMessage: "Pesawat dihapus.",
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
                </section>
              </div>
            )}

            {tab === "rute" && (
              <div className="space-y-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAction(async () => {
                      await apiRequest("/admin/rute", {
                        method: "POST",
                        token,
                        body: {
                          idBandaraAsal: idAsal,
                          idBandaraTujuan: idTujuan,
                          jarakKm: jarakKm ? Number(jarakKm) : undefined,
                        },
                      });
                      setJarakKm("");
                    }, "Rute berhasil ditambahkan.");
                  }}
                  className="rounded-lg border border-border bg-surface p-5 shadow-sm"
                >
                  <h2 className="mb-4 text-base font-semibold text-foreground">
                    Tambah Rute Penerbangan
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Select
                      label="Bandara Asal"
                      required
                      value={idAsal}
                      onChange={(e) => setIdAsal(e.target.value)}
                    >
                      <option value="">Pilih Bandara Asal...</option>
                      {bandara.map((b) => (
                        <option key={b.idBandara} value={b.idBandara}>
                          {b.kodeIata} - {b.kota}
                        </option>
                      ))}
                    </Select>
                    <Select
                      label="Bandara Tujuan"
                      required
                      value={idTujuan}
                      onChange={(e) => setIdTujuan(e.target.value)}
                    >
                      <option value="">Pilih Bandara Tujuan...</option>
                      {bandara.map((b) => (
                        <option key={b.idBandara} value={b.idBandara}>
                          {b.kodeIata} - {b.kota}
                        </option>
                      ))}
                    </Select>
                    <Input
                      label="Jarak (km, opsional)"
                      type="number"
                      min={1}
                      placeholder="950"
                      value={jarakKm}
                      onChange={(e) => setJarakKm(e.target.value)}
                      className="tabular-nums"
                    />
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button type="submit" size="lg" isLoading={submitting}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Tambah Rute
                    </Button>
                  </div>
                </form>

                <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
                  {rute.length === 0 ? (
                    <EmptyState
                      icon={<Route className="h-6 w-6" aria-hidden="true" />}
                      title="Belum ada data rute"
                      description="Tambahkan rute penerbangan pertama menggunakan form di atas."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-border bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wider text-secondary">
                          <tr>
                            <th className="px-4 py-3.5">Rute</th>
                            <th className="px-4 py-3.5 text-right">Jarak</th>
                            <th className="px-4 py-3.5 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {rute.map((r) => (
                            <tr key={r.idRute} className="hover:bg-background">
                              <td className="px-4 py-3.5 font-semibold text-foreground">
                                {r.asalKode} → {r.tujuanKode}
                              </td>
                              <td className="px-4 py-3.5 text-right text-secondary tabular-nums">
                                {r.jarakKm ? `${r.jarakKm} km` : "—"}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="lg"
                                    aria-label={`Edit rute ${r.asalKode} ke ${r.tujuanKode}`}
                                    onClick={() => {
                                      const asal = bandara.find(
                                        (b) => b.kodeIata === r.asalKode
                                      );
                                      const tujuan = bandara.find(
                                        (b) => b.kodeIata === r.tujuanKode
                                      );
                                      setEditRute({
                                        idBandaraAsal: asal
                                          ? String(asal.idBandara)
                                          : "",
                                        idBandaraTujuan: tujuan
                                          ? String(tujuan.idBandara)
                                          : "",
                                        jarakKm:
                                          r.jarakKm !== null
                                            ? String(r.jarakKm)
                                            : "",
                                      });
                                      setEditModal({
                                        type: "rute",
                                        id: r.idRute,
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
                                    aria-label={`Hapus rute ${r.asalKode} ke ${r.tujuanKode}`}
                                    onClick={() =>
                                      setDeleteTarget({
                                        label: `Rute ${r.asalKode} → ${r.tujuanKode}`,
                                        endpoint: `/admin/rute/${r.idRute}`,
                                        successMessage: "Rute dihapus.",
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
                </section>
              </div>
            )}

            {tab === "layanan" && (
              <div className="space-y-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAction(async () => {
                      await apiRequest("/admin/layanan-tambahan", {
                        method: "POST",
                        token,
                        body: {
                          namaLayanan,
                          harga: Number(hargaLayanan),
                          kategoriLayanan,
                          beratKg: beratKg ? Number(beratKg) : undefined,
                        },
                      });
                      setNamaLayanan("");
                      setHargaLayanan("");
                      setBeratKg("");
                    }, "Layanan tambahan berhasil ditambahkan.");
                  }}
                  className="rounded-lg border border-border bg-surface p-5 shadow-sm"
                >
                  <h2 className="mb-4 text-base font-semibold text-foreground">
                    Tambah Layanan Tambahan
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Input
                      label="Nama Layanan"
                      placeholder="Bagasi Ekstra 10kg"
                      required
                      value={namaLayanan}
                      onChange={(e) => setNamaLayanan(e.target.value)}
                    />
                    <Input
                      label="Harga (IDR)"
                      type="number"
                      min={0}
                      placeholder="150000"
                      required
                      value={hargaLayanan}
                      onChange={(e) => setHargaLayanan(e.target.value)}
                      className="tabular-nums"
                    />
                    <Select
                      label="Kategori"
                      value={kategoriLayanan}
                      onChange={(e) => setKategoriLayanan(e.target.value)}
                    >
                      <option value="MAKANAN">Makanan</option>
                      <option value="BAGASI">Bagasi</option>
                      <option value="ASURANSI">Asuransi</option>
                      <option value="KURSI">Kursi</option>
                    </Select>
                    <Input
                      label="Berat (kg, opsional)"
                      type="number"
                      min={0}
                      placeholder="10"
                      value={beratKg}
                      onChange={(e) => setBeratKg(e.target.value)}
                      className="tabular-nums"
                    />
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button type="submit" size="lg" isLoading={submitting}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Tambah Layanan
                    </Button>
                  </div>
                </form>

                <section className="overflow-hidden rounded-lg border border-border bg-surface shadow-sm">
                  {layanan.length === 0 ? (
                    <EmptyState
                      icon={
                        <Briefcase className="h-6 w-6" aria-hidden="true" />
                      }
                      title="Belum ada layanan tambahan"
                      description="Tambahkan layanan tambahan pertama menggunakan form di atas."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-border bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wider text-secondary">
                          <tr>
                            <th className="px-4 py-3.5">Nama Layanan</th>
                            <th className="px-4 py-3.5">Kategori</th>
                            <th className="px-4 py-3.5 text-right">Harga</th>
                            <th className="px-4 py-3.5 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {layanan.map((l) => (
                            <tr
                              key={l.idLayanan}
                              className="hover:bg-background"
                            >
                              <td className="px-4 py-3.5 font-medium text-foreground">
                                {l.namaLayanan}
                              </td>
                              <td className="px-4 py-3.5 text-secondary">
                                {l.kategoriLayanan}
                              </td>
                              <td className="px-4 py-3.5 text-right font-semibold text-foreground tabular-nums">
                                {formatRupiah(l.harga)}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="lg"
                                    aria-label={`Edit layanan ${l.namaLayanan}`}
                                    onClick={() => {
                                      setEditLayanan({
                                        namaLayanan: l.namaLayanan,
                                        harga: String(l.harga),
                                        kategoriLayanan: l.kategoriLayanan,
                                        beratKg:
                                          l.beratKg !== null
                                            ? String(l.beratKg)
                                            : "",
                                      });
                                      setEditModal({
                                        type: "layanan",
                                        id: l.idLayanan,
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
                                    aria-label={`Hapus layanan ${l.namaLayanan}`}
                                    onClick={() =>
                                      setDeleteTarget({
                                        label: `Layanan ${l.namaLayanan}`,
                                        endpoint: `/admin/layanan-tambahan/${l.idLayanan}`,
                                        successMessage: "Layanan dihapus.",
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
                </section>
              </div>
            )}
          </>
        )}

        <Dialog
          open={editModal !== null}
          onClose={() => {
            if (!submitting) setEditModal(null);
          }}
          title={
            editModal?.type === "bandara"
              ? "Edit Bandara"
              : editModal?.type === "maskapai"
                ? "Edit Maskapai"
                : editModal?.type === "pesawat"
                  ? "Edit Pesawat"
                  : editModal?.type === "rute"
                    ? "Edit Rute"
                    : "Edit Layanan Tambahan"
          }
        >
          {editModal?.type === "bandara" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAction(async () => {
                  await apiRequest(`/admin/bandara/${editModal.id}`, {
                    method: "PUT",
                    token,
                    body: editBandara,
                  });
                  setEditModal(null);
                }, "Bandara berhasil diperbarui.");
              }}
              className="space-y-4"
            >
              <Input
                label="Kode IATA (3 huruf)"
                maxLength={3}
                required
                value={editBandara.kodeIata}
                onChange={(e) =>
                  setEditBandara({
                    ...editBandara,
                    kodeIata: e.target.value.toUpperCase(),
                  })
                }
              />
              <Input
                label="Nama Bandara"
                required
                value={editBandara.namaBandara}
                onChange={(e) =>
                  setEditBandara({
                    ...editBandara,
                    namaBandara: e.target.value,
                  })
                }
              />
              <Input
                label="Kota"
                required
                value={editBandara.kota}
                onChange={(e) =>
                  setEditBandara({ ...editBandara, kota: e.target.value })
                }
              />
              <Input
                label="Negara"
                required
                value={editBandara.negara}
                onChange={(e) =>
                  setEditBandara({ ...editBandara, negara: e.target.value })
                }
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setEditModal(null)}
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

          {editModal?.type === "maskapai" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAction(async () => {
                  await apiRequest(`/admin/maskapai/${editModal.id}`, {
                    method: "PUT",
                    token,
                    body: editMaskapai,
                  });
                  setEditModal(null);
                }, "Maskapai berhasil diperbarui.");
              }}
              className="space-y-4"
            >
              <Input
                label="Kode IATA (2 karakter)"
                maxLength={2}
                required
                value={editMaskapai.kodeIata}
                onChange={(e) =>
                  setEditMaskapai({
                    ...editMaskapai,
                    kodeIata: e.target.value.toUpperCase(),
                  })
                }
              />
              <Input
                label="Nama Maskapai"
                required
                value={editMaskapai.namaMaskapai}
                onChange={(e) =>
                  setEditMaskapai({
                    ...editMaskapai,
                    namaMaskapai: e.target.value,
                  })
                }
              />
              <Input
                label="Negara Asal"
                required
                value={editMaskapai.negaraAsal}
                onChange={(e) =>
                  setEditMaskapai({
                    ...editMaskapai,
                    negaraAsal: e.target.value,
                  })
                }
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setEditModal(null)}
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

          {editModal?.type === "pesawat" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAction(async () => {
                  await apiRequest(`/admin/pesawat/${editModal.id}`, {
                    method: "PUT",
                    token,
                    body: {
                      idMaskapai: Number(editPesawat.idMaskapai),
                      noRegistrasi: editPesawat.noRegistrasi,
                      tipePesawat: editPesawat.tipePesawat,
                      kapasitas: Number(editPesawat.kapasitas),
                    },
                  });
                  setEditModal(null);
                }, "Pesawat berhasil diperbarui.");
              }}
              className="space-y-4"
            >
              <Select
                label="Maskapai"
                required
                value={editPesawat.idMaskapai}
                onChange={(e) =>
                  setEditPesawat({
                    ...editPesawat,
                    idMaskapai: e.target.value,
                  })
                }
              >
                {maskapai.map((m) => (
                  <option key={m.idMaskapai} value={m.idMaskapai}>
                    {m.namaMaskapai}
                  </option>
                ))}
              </Select>
              <Input
                label="No. Registrasi"
                required
                value={editPesawat.noRegistrasi}
                onChange={(e) =>
                  setEditPesawat({
                    ...editPesawat,
                    noRegistrasi: e.target.value.toUpperCase(),
                  })
                }
              />
              <Input
                label="Tipe Pesawat"
                required
                value={editPesawat.tipePesawat}
                onChange={(e) =>
                  setEditPesawat({
                    ...editPesawat,
                    tipePesawat: e.target.value,
                  })
                }
              />
              <Input
                label="Kapasitas Kursi"
                type="number"
                min={1}
                required
                value={editPesawat.kapasitas}
                onChange={(e) =>
                  setEditPesawat({
                    ...editPesawat,
                    kapasitas: e.target.value,
                  })
                }
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setEditModal(null)}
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

          {editModal?.type === "rute" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (editRute.idBandaraAsal === editRute.idBandaraTujuan) {
                  setError("Bandara asal dan tujuan tidak boleh sama.");
                  return;
                }
                void handleAction(async () => {
                  await apiRequest(`/admin/rute/${editModal.id}`, {
                    method: "PUT",
                    token,
                    body: {
                      idBandaraAsal: Number(editRute.idBandaraAsal),
                      idBandaraTujuan: Number(editRute.idBandaraTujuan),
                      jarakKm: editRute.jarakKm
                        ? Number(editRute.jarakKm)
                        : null,
                    },
                  });
                  setEditModal(null);
                }, "Rute berhasil diperbarui.");
              }}
              className="space-y-4"
            >
              <Select
                label="Bandara Asal"
                required
                value={editRute.idBandaraAsal}
                onChange={(e) =>
                  setEditRute({ ...editRute, idBandaraAsal: e.target.value })
                }
              >
                <option value="">Pilih Bandara Asal...</option>
                {bandara.map((b) => (
                  <option key={b.idBandara} value={b.idBandara}>
                    {b.kodeIata} - {b.kota}
                  </option>
                ))}
              </Select>
              <Select
                label="Bandara Tujuan"
                required
                value={editRute.idBandaraTujuan}
                onChange={(e) =>
                  setEditRute({ ...editRute, idBandaraTujuan: e.target.value })
                }
              >
                <option value="">Pilih Bandara Tujuan...</option>
                {bandara.map((b) => (
                  <option key={b.idBandara} value={b.idBandara}>
                    {b.kodeIata} - {b.kota}
                  </option>
                ))}
              </Select>
              <Input
                label="Jarak (km, opsional)"
                type="number"
                min={1}
                value={editRute.jarakKm}
                onChange={(e) =>
                  setEditRute({ ...editRute, jarakKm: e.target.value })
                }
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setEditModal(null)}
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

          {editModal?.type === "layanan" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAction(async () => {
                  await apiRequest(
                    `/admin/layanan-tambahan/${editModal.id}`,
                    {
                      method: "PUT",
                      token,
                      body: {
                        namaLayanan: editLayanan.namaLayanan,
                        harga: Number(editLayanan.harga),
                        kategoriLayanan: editLayanan.kategoriLayanan,
                        beratKg: editLayanan.beratKg
                          ? Number(editLayanan.beratKg)
                          : null,
                      },
                    }
                  );
                  setEditModal(null);
                }, "Layanan tambahan berhasil diperbarui.");
              }}
              className="space-y-4"
            >
              <Input
                label="Nama Layanan"
                required
                value={editLayanan.namaLayanan}
                onChange={(e) =>
                  setEditLayanan({
                    ...editLayanan,
                    namaLayanan: e.target.value,
                  })
                }
              />
              <Input
                label="Harga (IDR)"
                type="number"
                min={0}
                required
                value={editLayanan.harga}
                onChange={(e) =>
                  setEditLayanan({ ...editLayanan, harga: e.target.value })
                }
              />
              <Select
                label="Kategori"
                value={editLayanan.kategoriLayanan}
                onChange={(e) =>
                  setEditLayanan({
                    ...editLayanan,
                    kategoriLayanan: e.target.value,
                  })
                }
              >
                <option value="MAKANAN">Makanan</option>
                <option value="BAGASI_KABIN">Bagasi Kabin</option>
                <option value="BAGASI_TERCATAT">Bagasi Tercatat</option>
                <option value="ASURANSI">Asuransi</option>
                <option value="LAINNYA">Lainnya</option>
              </Select>
              <Input
                label="Berat (kg, opsional)"
                type="number"
                min={0}
                value={editLayanan.beratKg}
                onChange={(e) =>
                  setEditLayanan({ ...editLayanan, beratKg: e.target.value })
                }
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setEditModal(null)}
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
