"use client";

import { Alert, Button, Input, LoadingSkeleton, Select } from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ROLE_HOME_PATH } from "@/features/auth/types";
import { ApiClientError, apiRequest } from "@/lib/api";
import { BarChart3, Menu, Plane, Search, ShieldCheck, Ticket, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useState } from "react";

interface FlightMeta {
  bandara: Array<{ idBandara: number; kodeIata: string; namaBandara: string; kota: string }>;
  kelasKabin: Array<{ idKelas: number; namaKelas: string }>;
}

interface SearchErrors {
  asal?: string;
  tujuan?: string;
  tanggal?: string;
  penumpang?: string;
  kelas?: string;
}

const serviceHighlights = [
  {
    title: "Pencarian & Pemesanan",
    description: "Cari jadwal penerbangan, pilih kursi visual, dan kelola data penumpang.",
    icon: Ticket,
  },
  {
    title: "Check-in & Boarding Pass",
    description: "Check-in online atau di bandara dengan penerbitan kode boarding pass.",
    icon: ShieldCheck,
  },
  {
    title: "Operasional & Jadwal",
    description: "Pengelolaan rute, armada, tarif kelas kabin, dan pemrosesan refund.",
    icon: Plane,
  },
  {
    title: "Laporan Manajemen",
    description: "Pantau pendapatan, rute terlaris, dan keterisian kursi secara real-time.",
    icon: BarChart3,
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [meta, setMeta] = useState<FlightMeta | null>(null);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [asal, setAsal] = useState("");
  const [tujuan, setTujuan] = useState("");
  const [tanggal, setTanggal] = useState("");
  const [penumpang, setPenumpang] = useState("1");
  const [kelas, setKelas] = useState("");
  const [formErrors, setFormErrors] = useState<SearchErrors>({});

  const loadMeta = useCallback(async () => {
    setMetaLoading(true);
    setMetaError(null);
    try {
      const data = await apiRequest<FlightMeta>("/flights/meta");
      setMeta(data);
    } catch (err) {
      setMetaError(
        err instanceof ApiClientError
          ? err.message
          : "Gagal memuat daftar bandara dan kelas kabin."
      );
    } finally {
      setMetaLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: SearchErrors = {};

    if (!asal) errors.asal = "Pilih bandara asal.";
    if (!tujuan) errors.tujuan = "Pilih bandara tujuan.";
    if (asal && tujuan && asal === tujuan) {
      errors.tujuan = "Bandara tujuan tidak boleh sama dengan bandara asal.";
    }
    if (!tanggal) errors.tanggal = "Pilih tanggal keberangkatan.";

    const count = Number(penumpang);
    if (!Number.isInteger(count) || count < 1 || count > 9) {
      errors.penumpang = "Jumlah penumpang harus antara 1 hingga 9.";
    }
    if (!kelas) errors.kelas = "Pilih kelas kabin.";

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const params = new URLSearchParams({
      asal,
      tujuan,
      tanggal,
      penumpang: String(count),
      kelas,
    });
    router.push(`/penerbangan?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="container mx-auto flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 rounded-control">
            <div className="flex h-9 w-9 items-center justify-center rounded-control bg-primary text-white">
              <Plane className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-lg font-bold tracking-tight text-foreground">AeroTiket</span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden sm:flex items-center gap-4">
            <Link
              href="/penerbangan"
              className="text-sm font-semibold text-secondary hover:text-foreground transition-colors"
            >
              Cari Penerbangan
            </Link>
            {user ? (
              <Link href={ROLE_HOME_PATH[user.role]}>
                <Button variant="primary" size="md">
                  Dashboard
                </Button>
              </Link>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link href="/masuk">
                  <Button variant="secondary" size="md">
                    Masuk
                  </Button>
                </Link>
                <Link href="/daftar">
                  <Button variant="primary" size="md">
                    Daftar
                  </Button>
                </Link>
              </div>
            )}
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileMenuOpen}
            className="sm:hidden inline-flex h-11 w-11 items-center justify-center rounded-control border border-border bg-surface text-foreground hover:bg-background"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-border bg-surface px-6 py-4 space-y-3">
            <Link
              href="/penerbangan"
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-control px-3 py-2.5 text-sm font-semibold text-foreground hover:bg-background"
            >
              Cari Penerbangan
            </Link>
            {user ? (
              <Link
                href={ROLE_HOME_PATH[user.role]}
                onClick={() => setMobileMenuOpen(false)}
                className="block"
              >
                <Button variant="primary" size="lg" className="w-full">
                  Dashboard
                </Button>
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <Link href="/masuk" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="secondary" size="lg" className="w-full">
                    Masuk
                  </Button>
                </Link>
                <Link href="/daftar" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" size="lg" className="w-full">
                    Daftar
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <section className="container mx-auto py-12 md:py-16 space-y-10">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-medium uppercase tracking-[0.02em] text-primary">
              Sistem Pemesanan Tiket Penerbangan
            </p>
            <h1 className="text-[36px] sm:text-[44px] font-bold leading-[1.08] tracking-[-0.02em] text-foreground">
              Perjalanan udara yang terencana dengan tenang.
            </h1>
            <p className="text-base leading-[1.6] text-secondary">
              Cari jadwal penerbangan domestik dan regional, pilih kursi sesuai konfigurasi
              pesawat, dan kelola tiket Anda dalam satu tempat.
            </p>
          </div>

          {/* Flight Search Panel */}
          <div className="rounded-card border border-border bg-surface p-6">
            {metaError ? (
              <Alert
                variant="error"
                title="Gagal Memuat Data Pencarian"
                action={
                  <Button variant="secondary" size="sm" onClick={loadMeta}>
                    Coba Lagi
                  </Button>
                }
              >
                {metaError}
              </Alert>
            ) : metaLoading ? (
              <LoadingSkeleton lines={3} />
            ) : (
              <form onSubmit={handleSearch} noValidate className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <Select
                    label="Bandara Asal"
                    value={asal}
                    onChange={(e) => {
                      setAsal(e.target.value);
                      setFormErrors((prev) => ({ ...prev, asal: undefined }));
                    }}
                    error={formErrors.asal}
                    required
                  >
                    <option value="">Pilih asal</option>
                    {meta?.bandara.map((b) => (
                      <option key={b.idBandara} value={b.kodeIata}>
                        {b.kodeIata} · {b.kota} — {b.namaBandara}
                      </option>
                    ))}
                  </Select>

                  <Select
                    label="Bandara Tujuan"
                    value={tujuan}
                    onChange={(e) => {
                      setTujuan(e.target.value);
                      setFormErrors((prev) => ({ ...prev, tujuan: undefined }));
                    }}
                    error={formErrors.tujuan}
                    required
                  >
                    <option value="">Pilih tujuan</option>
                    {meta?.bandara.map((b) => (
                      <option key={b.idBandara} value={b.kodeIata}>
                        {b.kodeIata} · {b.kota} — {b.namaBandara}
                      </option>
                    ))}
                  </Select>

                  <Input
                    label="Tanggal Berangkat"
                    type="date"
                    value={tanggal}
                    onChange={(e) => {
                      setTanggal(e.target.value);
                      setFormErrors((prev) => ({ ...prev, tanggal: undefined }));
                    }}
                    error={formErrors.tanggal}
                    required
                  />

                  <Input
                    label="Penumpang"
                    type="number"
                    min={1}
                    max={9}
                    value={penumpang}
                    onChange={(e) => {
                      setPenumpang(e.target.value);
                      setFormErrors((prev) => ({ ...prev, penumpang: undefined }));
                    }}
                    error={formErrors.penumpang}
                    required
                  />

                  <Select
                    label="Kelas Kabin"
                    value={kelas}
                    onChange={(e) => {
                      setKelas(e.target.value);
                      setFormErrors((prev) => ({ ...prev, kelas: undefined }));
                    }}
                    error={formErrors.kelas}
                    required
                  >
                    <option value="">Pilih kelas</option>
                    {meta?.kelasKabin.map((k) => (
                      <option key={k.idKelas} value={k.idKelas}>
                        {k.namaKelas}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" size="lg" className="w-full sm:w-auto">
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>Cari Penerbangan</span>
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* 4 Service Highlight Cards */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {serviceHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-card border border-border bg-surface p-6 space-y-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-pill bg-primary-soft text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold leading-[1.3] text-foreground">
                      {item.title}
                    </h2>
                    <p className="text-sm leading-[1.6] text-secondary">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        <section
          aria-label="Destinasi Populer"
          className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 animate-fade-in-up"
        >
          <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                Destinasi Populer Nusantara
              </h2>
              <p className="text-sm text-secondary">
                Pilih kota tujuan favorit untuk langsung mengisi form pencarian
                penerbangan.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                code: "DPS",
                city: "Denpasar, Bali",
                airport: "Ngurah Rai",
                tag: "Pariwisata",
              },
              {
                code: "CGK",
                city: "Jakarta",
                airport: "Soekarno-Hatta",
                tag: "Bisnis & Hub",
              },
              {
                code: "SUB",
                city: "Surabaya",
                airport: "Juanda",
                tag: "Jawa Timur",
              },
              {
                code: "UPG",
                city: "Makassar",
                airport: "Sultan Hasanuddin",
                tag: "Indonesia Timur",
              },
            ].map((dest) => (
              <button
                key={dest.code}
                type="button"
                onClick={() => {
                  setTujuan(dest.code);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="group flex flex-col justify-between rounded-lg border border-border bg-surface p-5 text-left shadow-sm transition-all hover:border-primary/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-lg font-bold text-primary">
                    {dest.code}
                  </span>
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-medium text-primary">
                    {dest.tag}
                  </span>
                </div>
                <div className="mt-4">
                  <p className="font-semibold text-foreground group-hover:text-primary">
                    {dest.city}
                  </p>
                  <p className="text-xs text-secondary">{dest.airport}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
