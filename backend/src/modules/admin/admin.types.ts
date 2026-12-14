export interface Bandara {
  idBandara: number;
  kodeIata: string;
  namaBandara: string;
  kota: string;
  negara: string;
}

export interface Maskapai {
  idMaskapai: number;
  kodeIata: string;
  namaMaskapai: string;
  negaraAsal: string;
}

export interface Pesawat {
  idPesawat: number;
  idMaskapai: number;
  namaMaskapai?: string;
  noRegistrasi: string;
  tipePesawat: string;
  kapasitas: number;
}

export interface KelasKabin {
  idKelas: number;
  namaKelas: string;
}

export interface Rute {
  idRute: number;
  idBandaraAsal: number;
  idBandaraTujuan: number;
  asalKode?: string;
  tujuanKode?: string;
  jarakKm: number | null;
}

export type KategoriLayanan =
  "BAGASI_KABIN" | "BAGASI_TERCATAT" | "MAKANAN" | "ASURANSI" | "LAINNYA";

export interface LayananTambahan {
  idLayanan: number;
  namaLayanan: string;
  harga: number;
  kategoriLayanan: KategoriLayanan;
  beratKg: number | null;
  deskripsi: string | null;
}

export type StatusPenerbangan = "Terjadwal" | "Tertunda" | "Berangkat" | "Tiba" | "Dibatalkan";

export interface Penerbangan {
  idPenerbangan: number;
  noPenerbangan: string;
  idRute: number;
  idPesawat: number;
  asalKode?: string;
  tujuanKode?: string;
  namaMaskapai?: string;
  tipePesawat?: string;
  waktuBerangkat: string;
  waktuTiba: string;
  status: StatusPenerbangan;
  terminalKeberangkatan: string | null;
  gateKeberangkatan: string | null;
  terminalKedatangan: string | null;
  gateKedatangan: string | null;
}

export interface Tarif {
  idTarif: number;
  idPenerbangan: number;
  idKelas: number;
  namaKelas?: string;
  noPenerbangan?: string;
  harga: number;
  kuotaKursi: number;
  bagasiKabinKg: number;
  bagasiTercatatKg: number;
}
