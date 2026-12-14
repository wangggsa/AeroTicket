"use client";

import {
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  Select,
  StatusBadge,
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ROLE_HOME_PATH } from "@/features/auth/types";
import { ApiClientError, apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggalWaktuWib } from "@/lib/format";
import { Briefcase, Filter, Plane, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { Suspense, useCallback, useEffect, useState } from "react";

interface FlightItem {
  idPenerbangan: number;
  noPenerbangan: string;
  idTarif: number;
  idKelas: number;
  namaKelas: string;
  harga: number;
  sisaKuota: number;
  bagasiKabinKg: number;
  bagasiTercatatKg: number;
  waktuBerangkat: string;
  waktuTiba: string;
  status: string;
  asal: { kodeIata: string; kota: string };
  tujuan: { kodeIata: string; kota: string };
  maskapai: { kodeIata: string; namaMaskapai: string };
  pesawat: { tipePesawat: string };
}

interface FlightMeta {
  bandara: Array<{ idBandara: number; kodeIata: string; kota: string }>;
  maskapai: Array<{ idMaskapai: number; kodeIata: string; namaMaskapai: string }>;
  kelasKabin: Array<{ idKelas: number; namaKelas: string }>;
}

function formatDuration(startIso: string, endIso: string): string {
  const diffMs = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (Number.isNaN(diffMs) || diffMs <= 0) return "-";
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return hours > 0 ? `${hours}j ${mins}m` : `${mins}m`;
}

function FlightsContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [meta, setMeta] = useState<FlightMeta>({ bandara: [], maskapai: [], kelasKabin: [] });
  const [flights, setFlights] = useState<FlightItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [asal, setAsal] = useState(searchParams.get("asal") ?? "");
  const [tujuan, setTujuan] = useState(searchParams.get("tujuan") ?? "");
  const [tanggal, setTanggal] = useState(searchParams.get("tanggal") ?? "");
  const penumpang = searchParams.get("penumpang") ?? "1";
  const [kelas, setKelas] = useState(searchParams.get("kelas") ?? "");
  const [maskapai, setMaskapai] = useState(searchParams.get("maskapai") ?? "");
  const [waktu, setWaktu] = useState(searchParams.get("waktu") ?? "");
  const [hargaMin, setHargaMin] = useState(searchParams.get("hargaMin") ?? "");
  const [hargaMax, setHargaMax] = useState(searchParams.get("hargaMax") ?? "");
  const [urutkan, setUrutkan] = useState(searchParams.get("urutkan") ?? "waktu_asc");

  useEffect(() => {
    apiRequest<FlightMeta>("/flights/meta")
      .then(setMeta)
      .catch(() => {
        // Metadata opsional untuk filter; daftar penerbangan tetap dapat dimuat
      });
  }, []);

  const fetchFlights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (asal) qs.set("asal", asal);
      if (tujuan) qs.set("tujuan", tujuan);
      if (tanggal) qs.set("tanggal", tanggal);
      if (penumpang) qs.set("penumpang", penumpang);
      if (kelas) qs.set("kelas", kelas);
      if (maskapai) qs.set("maskapai", maskapai);
      if (waktu) qs.set("waktu", waktu);
      if (hargaMin) qs.set("hargaMin", hargaMin);
      if (hargaMax) qs.set("hargaMax", hargaMax);
      if (urutkan) qs.set("urutkan", urutkan);

      const data = await apiRequest<FlightItem[]>(`/flights?${qs.toString()}`);
      setFlights(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Gagal memuat daftar penerbangan.");
    } finally {
      setLoading(false);
    }
  }, [asal, tujuan, tanggal, penumpang, kelas, maskapai, waktu, hargaMin, hargaMax, urutkan]);

  useEffect(() => {
    fetchFlights();
  }, [fetchFlights]);

  const resetFilters = () => {
    setMaskapai("");
    setWaktu("");
    setHargaMin("");
    setHargaMax("");
    setUrutkan("waktu_asc");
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

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden sm:inline-block text-sm font-semibold text-secondary hover:text-foreground"
            >
              Ubah Pencarian
            </Link>
            {user ? (
              <Link href={ROLE_HOME_PATH[user.role]}>
                <Button variant="primary" size="md">
                  Dashboard
                </Button>
              </Link>
            ) : (
              <Link href="/masuk">
                <Button variant="secondary" size="md">
                  Masuk
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto flex-1 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[28px] sm:text-[32px] font-bold leading-[1.15] tracking-[-0.01em] text-foreground">
              {asal && tujuan ? `${asal} → ${tujuan}` : "Jadwal Penerbangan Tersedia"}
            </h1>
            <p className="text-sm text-secondary tabular-nums">
              {flights.length} pilihan tarif • {penumpang} penumpang
              {tanggal ? ` • ${tanggal}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setMobileFilterOpen((prev) => !prev)}
              className="lg:hidden flex-1 sm:flex-initial"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filter</span>
            </Button>

            <div className="flex-1 sm:w-56">
              <Select
                aria-label="Urutkan hasil penerbangan"
                value={urutkan}
                onChange={(e) => setUrutkan(e.target.value)}
              >
                <option value="waktu_asc">Berangkat Terawal</option>
                <option value="harga_asc">Harga Termurah</option>
                <option value="harga_desc">Harga Termahal</option>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Filter Sidebar */}
          <aside
            aria-label="Filter pencarian"
            className={`${
              mobileFilterOpen ? "block" : "hidden"
            } lg:block w-full lg:w-72 shrink-0 rounded-card border border-border bg-surface p-5 space-y-4 h-fit`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
                <Filter className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Filter Pencarian</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Reset
              </button>
            </div>

            <Select label="Asal" value={asal} onChange={(e) => setAsal(e.target.value)}>
              <option value="">Semua Asal</option>
              {meta.bandara.map((b) => (
                <option key={b.idBandara} value={b.kodeIata}>
                  {b.kodeIata} · {b.kota}
                </option>
              ))}
            </Select>

            <Select label="Tujuan" value={tujuan} onChange={(e) => setTujuan(e.target.value)}>
              <option value="">Semua Tujuan</option>
              {meta.bandara.map((b) => (
                <option key={b.idBandara} value={b.kodeIata}>
                  {b.kodeIata} · {b.kota}
                </option>
              ))}
            </Select>

            <Input
              label="Tanggal"
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
            />

            <Select
              label="Maskapai"
              value={maskapai}
              onChange={(e) => setMaskapai(e.target.value)}
            >
              <option value="">Semua Maskapai</option>
              {meta.maskapai.map((m) => (
                <option key={m.idMaskapai} value={m.kodeIata}>
                  {m.namaMaskapai}
                </option>
              ))}
            </Select>

            <Select label="Kelas Kabin" value={kelas} onChange={(e) => setKelas(e.target.value)}>
              <option value="">Semua Kelas</option>
              {meta.kelasKabin.map((k) => (
                <option key={k.idKelas} value={k.idKelas}>
                  {k.namaKelas}
                </option>
              ))}
            </Select>

            <Select
              label="Waktu Berangkat"
              value={waktu}
              onChange={(e) => setWaktu(e.target.value)}
            >
              <option value="">Semua Waktu</option>
              <option value="pagi">Pagi (00:00 – 11:59)</option>
              <option value="siang">Siang (12:00 – 17:59)</option>
              <option value="malam">Malam (18:00 – 23:59)</option>
            </Select>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Harga Min"
                type="number"
                min={0}
                value={hargaMin}
                onChange={(e) => setHargaMin(e.target.value)}
                placeholder="0"
              />
              <Input
                label="Harga Max"
                type="number"
                min={0}
                value={hargaMax}
                onChange={(e) => setHargaMax(e.target.value)}
                placeholder="5000000"
              />
            </div>
          </aside>

          {/* Flight Results */}
          <div className="flex-1 min-w-0 space-y-4">
            {error ? (
              <ErrorState message={error} onRetry={fetchFlights} />
            ) : loading ? (
              <div className="space-y-4">
                <LoadingSkeleton lines={3} />
                <LoadingSkeleton lines={3} />
              </div>
            ) : flights.length === 0 ? (
              <EmptyState
                title="Tidak ada penerbangan yang sesuai"
                description="Coba ubah tanggal keberangkatan, rute, atau reset filter pencarian."
                action={
                  <Button variant="secondary" size="md" onClick={resetFilters}>
                    Reset Filter
                  </Button>
                }
              />
            ) : (
              flights.map((f) => (
                <article
                  key={`${f.idPenerbangan}-${f.idTarif}`}
                  className="rounded-card border border-border bg-surface p-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-foreground">
                        {f.maskapai.namaMaskapai}
                      </h2>
                      <StatusBadge variant="neutral">{f.noPenerbangan}</StatusBadge>
                      <StatusBadge variant={f.status === "Tertunda" ? "warning" : "success"}>
                        {f.status}
                      </StatusBadge>
                    </div>
                    <p className="text-xs text-secondary tabular-nums">
                      {f.namaKelas} • {f.pesawat.tipePesawat} • Sisa {f.sisaKuota} kursi
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-xs text-secondary tabular-nums">
                      <Briefcase className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      Kabin {f.bagasiKabinKg} kg • Bagasi {f.bagasiTercatatKg} kg
                    </p>
                  </div>

                  <div className="flex items-center gap-4 sm:gap-6 tabular-nums">
                    <div>
                      <p className="text-base font-semibold text-foreground">
                        {formatTanggalWaktuWib(f.waktuBerangkat)}
                      </p>
                      <p className="text-xs text-secondary">
                        {f.asal.kodeIata} · {f.asal.kota}
                      </p>
                    </div>
                    <div className="text-center px-2">
                      <p className="text-[11px] font-medium text-secondary">
                        {formatDuration(f.waktuBerangkat, f.waktuTiba)}
                      </p>
                      <div className="text-primary font-bold">→</div>
                    </div>
                    <div>
                      <p className="text-base font-semibold text-foreground">
                        {formatTanggalWaktuWib(f.waktuTiba)}
                      </p>
                      <p className="text-xs text-secondary">
                        {f.tujuan.kodeIata} · {f.tujuan.kota}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-3 border-t md:border-t-0 pt-4 md:pt-0 border-border">
                    <p className="text-xl font-bold text-foreground tabular-nums">
                      {formatRupiah(f.harga)}
                    </p>
                    <Link
                      href={`/pesan/${f.idPenerbangan}?idTarif=${f.idTarif}&penumpang=${penumpang}`}
                      className="shrink-0"
                    >
                      <Button
                        variant="primary"
                        size="lg"
                        className="min-w-[136px] justify-center"
                      >
                        Pilih Kursi
                      </Button>
                    </Link>
                  </div>
                </article>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function PenerbanganPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
          <div className="w-full max-w-md">
            <LoadingSkeleton lines={3} />
          </div>
        </div>
      }
    >
      <FlightsContent />
    </Suspense>
  );
}
