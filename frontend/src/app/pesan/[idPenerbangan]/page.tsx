"use client";

import {
  Alert,
  Button,
  ErrorState,
  Input,
  LoadingSkeleton,
  Select,
  StatusBadge,
} from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ApiClientError, apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggalWaktuWib } from "@/lib/format";
import { Plane } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";

interface SeatItem {
  idKursi: number;
  nomorKursi: string;
  tersedia: boolean;
}

interface FlightDetail {
  idPenerbangan: number;
  noPenerbangan: string;
  namaKelas: string;
  harga: number;
  asalKode: string;
  tujuanKode: string;
  waktuBerangkat: string;
}

interface AddonItem {
  idLayanan: number;
  namaLayanan: string;
  harga: number;
  kategoriLayanan: string;
  beratKg: number | null;
}

interface PassengerForm {
  namaLengkap: string;
  jenisIdentitas: "KTP" | "KIA" | "PASPOR";
  noIdentitas: string;
  tanggalLahir: string;
  kewarganegaraan: string;
  tanggalKadaluarsaIdentitas: string;
  negaraPenerbit: string;
  idKursi: number | null;
  layananIds: number[];
}

function emptyPassenger(): PassengerForm {
  return {
    namaLengkap: "",
    jenisIdentitas: "KTP",
    noIdentitas: "",
    tanggalLahir: "",
    kewarganegaraan: "Indonesia",
    tanggalKadaluarsaIdentitas: "",
    negaraPenerbit: "",
    idKursi: null,
    layananIds: [],
  };
}

function BookingContent() {
  const params = useParams<{ idPenerbangan: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, token } = useAuth();

  const idPenerbangan = Number(params.idPenerbangan);
  const idTarif = Number(searchParams.get("idTarif"));
  const passengerCount = Math.min(9, Math.max(1, Number(searchParams.get("penumpang") ?? 1)));

  const [flight, setFlight] = useState<FlightDetail | null>(null);
  const [seats, setSeats] = useState<SeatItem[]>([]);
  const [addons, setAddons] = useState<AddonItem[]>([]);
  const [passengers, setPassengers] = useState<PassengerForm[]>(() =>
    Array.from({ length: passengerCount }, () => emptyPassenger())
  );
  const [activePassengerIdx, setActivePassengerIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadBookingData = useCallback(async () => {
    if (!idPenerbangan || !idTarif) {
      setLoadError("Parameter penerbangan atau tarif tidak lengkap.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const [seatRes, addonRes] = await Promise.all([
        apiRequest<{ flight: FlightDetail; seats: SeatItem[] }>(
          `/flights/${idPenerbangan}/seats?idTarif=${idTarif}`
        ),
        apiRequest<AddonItem[]>("/flights/addons"),
      ]);
      setFlight(seatRes.flight);
      setSeats(seatRes.seats);
      setAddons(addonRes);
    } catch (err) {
      setLoadError(err instanceof ApiClientError ? err.message : "Gagal memuat data pemesanan.");
    } finally {
      setLoading(false);
    }
  }, [idPenerbangan, idTarif]);

  useEffect(() => {
    loadBookingData();
  }, [loadBookingData]);

  const seatRows = useMemo(() => {
    const map = new Map<number, SeatItem[]>();
    for (const s of seats) {
      const rowNum = parseInt(s.nomorKursi.replace(/[^0-9]/g, ""), 10);
      if (!map.has(rowNum)) map.set(rowNum, []);
      map.get(rowNum)!.push(s);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [seats]);

  const selectedSeatIds = useMemo(
    () => new Set(passengers.map((p) => p.idKursi).filter((id): id is number => id !== null)),
    [passengers]
  );

  const baseTotal = flight ? flight.harga * passengers.length : 0;
  const addonTotal = useMemo(() => {
    return passengers.reduce((acc, p) => {
      const pAddons = p.layananIds.reduce(
        (s, id) => s + (addons.find((a) => a.idLayanan === id)?.harga ?? 0),
        0
      );
      return acc + pAddons;
    }, 0);
  }, [passengers, addons]);
  const totalHarga = baseTotal + addonTotal;

  const handleSelectSeat = (idKursi: number) => {
    setPassengers((prev) =>
      prev.map((p, idx) => (idx === activePassengerIdx ? { ...p, idKursi } : p))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!user || !token) {
      router.push("/masuk");
      return;
    }
    if (passengers.some((p) => p.idKursi === null)) {
      setSubmitError("Setiap penumpang harus memilih kursi terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ kodeBooking: string }>("/bookings", {
        method: "POST",
        token,
        body: {
          idPenerbangan,
          idTarif,
          penumpang: passengers.map((p) => ({
            ...p,
            idKursi: p.idKursi!,
            tanggalKadaluarsaIdentitas:
              p.jenisIdentitas === "PASPOR" ? p.tanggalKadaluarsaIdentitas : null,
            negaraPenerbit: p.jenisIdentitas === "PASPOR" ? p.negaraPenerbit || null : null,
          })),
        },
      });
      router.push(`/pelanggan?bookingBaru=${res.kodeBooking}`);
    } catch (err) {
      setSubmitError(err instanceof ApiClientError ? err.message : "Gagal membuat pemesanan.");
    } finally {
      setSubmitting(false);
    }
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
          <Link
            href="/penerbangan"
            className="text-sm font-semibold text-secondary hover:text-foreground"
          >
            Kembali ke Pencarian
          </Link>
        </div>
      </header>

      <main className="container mx-auto flex-1 py-8 space-y-6">
        {loadError ? (
          <ErrorState message={loadError} onRetry={loadBookingData} />
        ) : loading ? (
          <div className="space-y-4">
            <LoadingSkeleton lines={2} />
            <LoadingSkeleton lines={5} />
          </div>
        ) : (
          <>
            {flight && (
              <div className="rounded-card border border-border bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-bold text-foreground">
                      {flight.asalKode} → {flight.tujuanKode}
                    </h1>
                    <StatusBadge variant="neutral">{flight.noPenerbangan}</StatusBadge>
                    <StatusBadge variant="primary">{flight.namaKelas}</StatusBadge>
                  </div>
                  <p className="text-sm text-secondary tabular-nums">
                    Berangkat: {formatTanggalWaktuWib(flight.waktuBerangkat)} • {passengerCount}{" "}
                    penumpang
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-secondary">Estimasi Total</p>
                  <p className="text-2xl font-bold text-foreground tabular-nums">
                    {formatRupiah(totalHarga)}
                  </p>
                </div>
              </div>
            )}

            {submitError && (
              <Alert variant="error" title="Pemesanan Belum Dapat Diproses">
                {submitError}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Visual Seat Map */}
              <section
                aria-label="Pemilihan kursi"
                className="lg:col-span-5 rounded-card border border-border bg-surface p-5 space-y-4 h-fit"
              >
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold text-foreground">
                    1. Pilih Kursi ({flight?.namaKelas})
                  </h2>
                  <p className="text-xs text-secondary">
                    Pilih penumpang lalu klik kursi yang tersedia.
                  </p>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded bg-primary" /> Dipilih
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded bg-table-header border border-border" />{" "}
                    Terisi
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3.5 w-3.5 rounded bg-surface border border-border" />{" "}
                    Tersedia
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {passengers.map((p, idx) => {
                    const seatLabel =
                      seats.find((s) => s.idKursi === p.idKursi)?.nomorKursi ?? "-";
                    const isActive = activePassengerIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActivePassengerIdx(idx)}
                        className={`rounded-pill px-3 py-1.5 text-xs font-semibold border transition-colors ${
                          isActive
                            ? "bg-primary text-white border-primary"
                            : "bg-background text-foreground border-border hover:bg-primary-soft"
                        }`}
                      >
                        Penumpang {idx + 1} ({seatLabel})
                      </button>
                    );
                  })}
                </div>

                <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
                  {seatRows.map(([rowNum, rowSeats]) => {
                    const half = Math.ceil(rowSeats.length / 2);
                    const left = rowSeats.slice(0, half);
                    const right = rowSeats.slice(half);
                    return (
                      <div key={rowNum} className="flex items-center justify-between gap-2">
                        <div className="flex gap-1.5">
                          {left.map((s) => {
                            const isSelected = selectedSeatIds.has(s.idKursi);
                            return (
                              <button
                                key={s.idKursi}
                                type="button"
                                disabled={!s.tersedia}
                                onClick={() => handleSelectSeat(s.idKursi)}
                                aria-label={`Kursi ${s.nomorKursi}${!s.tersedia ? " terisi" : isSelected ? " dipilih" : ""}`}
                                className={`h-11 w-11 rounded-control text-xs font-semibold tabular-nums border transition-colors ${
                                  !s.tersedia
                                    ? "bg-table-header border-border text-secondary/60 cursor-not-allowed"
                                    : isSelected
                                      ? "bg-primary border-primary text-white"
                                      : "bg-surface border-border text-foreground hover:border-primary"
                                }`}
                              >
                                {s.nomorKursi}
                              </button>
                            );
                          })}
                        </div>
                        <span className="text-xs text-secondary font-mono tabular-nums">
                          {rowNum}
                        </span>
                        <div className="flex gap-1.5">
                          {right.map((s) => {
                            const isSelected = selectedSeatIds.has(s.idKursi);
                            return (
                              <button
                                key={s.idKursi}
                                type="button"
                                disabled={!s.tersedia}
                                onClick={() => handleSelectSeat(s.idKursi)}
                                aria-label={`Kursi ${s.nomorKursi}${!s.tersedia ? " terisi" : isSelected ? " dipilih" : ""}`}
                                className={`h-11 w-11 rounded-control text-xs font-semibold tabular-nums border transition-colors ${
                                  !s.tersedia
                                    ? "bg-table-header border-border text-secondary/60 cursor-not-allowed"
                                    : isSelected
                                      ? "bg-primary border-primary text-white"
                                      : "bg-surface border-border text-foreground hover:border-primary"
                                }`}
                              >
                                {s.nomorKursi}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Passenger Data & Summary */}
              <div className="lg:col-span-7 space-y-5">
                {passengers.map((p, idx) => (
                  <section
                    key={idx}
                    className="rounded-card border border-border bg-surface p-5 space-y-4"
                  >
                    <h2 className="text-lg font-semibold text-foreground">
                      2. Data Penumpang {idx + 1}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Nama Lengkap (sesuai identitas)"
                        required
                        value={p.namaLengkap}
                        onChange={(e) =>
                          setPassengers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, namaLengkap: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Nama lengkap"
                      />
                      <Select
                        label="Jenis Identitas"
                        value={p.jenisIdentitas}
                        onChange={(e) =>
                          setPassengers((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    jenisIdentitas: e.target.value as "KTP" | "KIA" | "PASPOR",
                                  }
                                : item
                            )
                          )
                        }
                      >
                        <option value="KTP">KTP</option>
                        <option value="KIA">KIA</option>
                        <option value="PASPOR">PASPOR</option>
                      </Select>
                      <Input
                        label="Nomor Identitas"
                        required
                        value={p.noIdentitas}
                        onChange={(e) =>
                          setPassengers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, noIdentitas: e.target.value } : item
                            )
                          )
                        }
                        placeholder="NIK / Nomor Paspor"
                      />
                      <Input
                        label="Tanggal Lahir"
                        required
                        type="date"
                        value={p.tanggalLahir}
                        onChange={(e) =>
                          setPassengers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, tanggalLahir: e.target.value } : item
                            )
                          )
                        }
                      />
                      <Input
                        label="Kewarganegaraan"
                        required
                        value={p.kewarganegaraan}
                        onChange={(e) =>
                          setPassengers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, kewarganegaraan: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Indonesia"
                      />
                      {p.jenisIdentitas === "PASPOR" && (
                        <>
                          <Input
                            label="Tanggal Kadaluarsa Paspor"
                            required
                            type="date"
                            value={p.tanggalKadaluarsaIdentitas}
                            onChange={(e) =>
                              setPassengers((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, tanggalKadaluarsaIdentitas: e.target.value }
                                    : item
                                )
                              )
                            }
                          />
                          <Input
                            label="Negara Penerbit Paspor"
                            value={p.negaraPenerbit}
                            onChange={(e) =>
                              setPassengers((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, negaraPenerbit: e.target.value } : item
                                )
                              )
                            }
                            placeholder="Indonesia"
                          />
                        </>
                      )}
                    </div>

                    {addons.length > 0 && (
                      <div className="pt-2 space-y-2">
                        <p className="text-sm font-semibold text-foreground">
                          Layanan Tambahan (Opsional)
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {addons.map((a) => {
                            const checked = p.layananIds.includes(a.idLayanan);
                            return (
                              <label
                                key={a.idLayanan}
                                className="flex items-center justify-between rounded-control border border-border bg-background px-3 py-2.5 text-xs cursor-pointer hover:border-primary"
                              >
                                <span className="flex items-center gap-2 text-foreground">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    className="h-4 w-4 accent-primary"
                                    onChange={(e) =>
                                      setPassengers((prev) =>
                                        prev.map((item, i) =>
                                          i === idx
                                            ? {
                                                ...item,
                                                layananIds: e.target.checked
                                                  ? [...item.layananIds, a.idLayanan]
                                                  : item.layananIds.filter(
                                                      (id) => id !== a.idLayanan
                                                    ),
                                              }
                                            : item
                                        )
                                      )
                                    }
                                  />
                                  <span>{a.namaLayanan}</span>
                                </span>
                                <span className="font-semibold text-primary tabular-nums">
                                  {formatRupiah(a.harga)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </section>
                ))}

                {/* Booking Summary */}
                <section className="rounded-card border border-border bg-surface p-5 space-y-4">
                  <h2 className="text-lg font-semibold text-foreground">3. Ringkasan Pemesanan</h2>
                  <div className="space-y-2 text-sm tabular-nums">
                    <div className="flex justify-between text-secondary">
                      <span>Tiket ({passengers.length} penumpang)</span>
                      <span className="text-foreground font-medium">{formatRupiah(baseTotal)}</span>
                    </div>
                    <div className="flex justify-between text-secondary">
                      <span>Layanan Tambahan</span>
                      <span className="text-foreground font-medium">
                        {formatRupiah(addonTotal)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-foreground">
                      <span>Total Tagihan</span>
                      <span>{formatRupiah(totalHarga)}</span>
                    </div>
                  </div>

                  <Button type="submit" size="lg" isLoading={submitting} className="w-full">
                    {submitting
                      ? "Memproses Pemesanan..."
                      : `Buat Pemesanan (${formatRupiah(totalHarga)})`}
                  </Button>
                </section>
              </div>
            </form>
          </>
        )}
      </main>
    </div>
  );
}

export default function PesanPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
          <div className="w-full max-w-md">
            <LoadingSkeleton lines={4} />
          </div>
        </div>
      }
    >
      <BookingContent />
    </Suspense>
  );
}
