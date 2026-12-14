import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../../middlewares/auth";
import { ApiError } from "../../shared/errors";
import { sendSuccess } from "../../shared/response";
import * as adminRepo from "./admin.repository";
import {
  bandaraSchema,
  layananTambahanSchema,
  maskapaiSchema,
  penerbanganSchema,
  pesawatSchema,
  ruteSchema,
  tarifSchema,
} from "./admin.validator";

function parseId(raw: string | string[] | undefined): number {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(val);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, "Parameter ID tidak valid.");
  }
  return id;
}

// --- BANDARA ---
export async function getBandara(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const data = await adminRepo.listBandara();
    sendSuccess(res, 200, "Daftar bandara.", data);
  } catch (err) {
    next(err);
  }
}

export async function postBandara(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = bandaraSchema.parse(req.body);
    const created = await adminRepo.createBandara(input);
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "CREATE_BANDARA",
      "bandara",
      String(created.idBandara),
      `Menambah bandara ${created.kodeIata}`
    );
    sendSuccess(res, 201, "Bandara berhasil ditambahkan.", created);
  } catch (err) {
    next(err);
  }
}

export async function removeBandara(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const deleted = await adminRepo.deleteBandara(id);
    if (!deleted) throw new ApiError(404, "Bandara tidak ditemukan.");
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "DELETE_BANDARA",
      "bandara",
      String(id),
      `Menghapus bandara ID ${id}`
    );
    sendSuccess(res, 200, "Bandara berhasil dihapus.", null);
  } catch (err) {
    next(err);
  }
}

// --- MASKAPAI ---
export async function getMaskapai(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const data = await adminRepo.listMaskapai();
    sendSuccess(res, 200, "Daftar maskapai.", data);
  } catch (err) {
    next(err);
  }
}

export async function postMaskapai(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = maskapaiSchema.parse(req.body);
    const created = await adminRepo.createMaskapai(input);
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "CREATE_MASKAPAI",
      "maskapai",
      String(created.idMaskapai),
      `Menambah maskapai ${created.kodeIata}`
    );
    sendSuccess(res, 201, "Maskapai berhasil ditambahkan.", created);
  } catch (err) {
    next(err);
  }
}

export async function removeMaskapai(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const deleted = await adminRepo.deleteMaskapai(id);
    if (!deleted) throw new ApiError(404, "Maskapai tidak ditemukan.");
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "DELETE_MASKAPAI",
      "maskapai",
      String(id),
      `Menghapus maskapai ID ${id}`
    );
    sendSuccess(res, 200, "Maskapai berhasil dihapus.", null);
  } catch (err) {
    next(err);
  }
}

// --- PESAWAT ---
export async function getPesawat(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const data = await adminRepo.listPesawat();
    sendSuccess(res, 200, "Daftar pesawat.", data);
  } catch (err) {
    next(err);
  }
}

export async function postPesawat(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = pesawatSchema.parse(req.body);
    const created = await adminRepo.createPesawat(input);
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "CREATE_PESAWAT",
      "pesawat",
      String(created.idPesawat),
      `Menambah pesawat ${created.noRegistrasi}`
    );
    sendSuccess(res, 201, "Pesawat berhasil ditambahkan.", created);
  } catch (err) {
    next(err);
  }
}

export async function removePesawat(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const deleted = await adminRepo.deletePesawat(id);
    if (!deleted) throw new ApiError(404, "Pesawat tidak ditemukan.");
    sendSuccess(res, 200, "Pesawat berhasil dihapus.", null);
  } catch (err) {
    next(err);
  }
}

// --- RUTE ---
export async function getRute(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const data = await adminRepo.listRute();
    sendSuccess(res, 200, "Daftar rute.", data);
  } catch (err) {
    next(err);
  }
}

export async function postRute(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = ruteSchema.parse(req.body);
    const created = await adminRepo.createRute({
      idBandaraAsal: input.idBandaraAsal,
      idBandaraTujuan: input.idBandaraTujuan,
      jarakKm: input.jarakKm ?? null,
    });
    sendSuccess(res, 201, "Rute berhasil ditambahkan.", created);
  } catch (err) {
    next(err);
  }
}

export async function removeRute(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const deleted = await adminRepo.deleteRute(id);
    if (!deleted) throw new ApiError(404, "Rute tidak ditemukan.");
    sendSuccess(res, 200, "Rute berhasil dihapus.", null);
  } catch (err) {
    next(err);
  }
}

// --- LAYANAN TAMBAHAN ---
export async function getLayanan(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const data = await adminRepo.listLayananTambahan();
    sendSuccess(res, 200, "Daftar layanan tambahan.", data);
  } catch (err) {
    next(err);
  }
}

export async function postLayanan(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = layananTambahanSchema.parse(req.body);
    const created = await adminRepo.createLayananTambahan({
      namaLayanan: input.namaLayanan,
      harga: input.harga,
      kategoriLayanan: input.kategoriLayanan,
      beratKg: input.beratKg ?? null,
      deskripsi: input.deskripsi ?? null,
    });
    sendSuccess(res, 201, "Layanan tambahan berhasil ditambahkan.", created);
  } catch (err) {
    next(err);
  }
}

export async function removeLayanan(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const deleted = await adminRepo.deleteLayananTambahan(id);
    if (!deleted) throw new ApiError(404, "Layanan tambahan tidak ditemukan.");
    sendSuccess(res, 200, "Layanan tambahan berhasil dihapus.", null);
  } catch (err) {
    next(err);
  }
}

// --- KELAS KABIN ---
export async function getKelasKabin(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const data = await adminRepo.listKelasKabin();
    sendSuccess(res, 200, "Daftar kelas kabin.", data);
  } catch (err) {
    next(err);
  }
}

// --- PENERBANGAN ---
export async function getPenerbangan(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await adminRepo.listPenerbangan();
    sendSuccess(res, 200, "Daftar jadwal penerbangan.", data);
  } catch (err) {
    next(err);
  }
}

export async function postPenerbangan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const input = penerbanganSchema.parse(req.body);
    const created = await adminRepo.createPenerbangan({
      noPenerbangan: input.noPenerbangan,
      idRute: input.idRute,
      idPesawat: input.idPesawat,
      waktuBerangkat: input.waktuBerangkat,
      waktuTiba: input.waktuTiba,
      status: input.status,
      terminalKeberangkatan: input.terminalKeberangkatan ?? null,
      gateKeberangkatan: input.gateKeberangkatan ?? null,
      terminalKedatangan: input.terminalKedatangan ?? null,
      gateKedatangan: input.gateKedatangan ?? null,
    });
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "CREATE_PENERBANGAN",
      "penerbangan",
      String(created.idPenerbangan),
      `Menambah jadwal ${created.noPenerbangan}`
    );
    sendSuccess(res, 201, "Jadwal penerbangan berhasil ditambahkan.", created);
  } catch (err) {
    next(err);
  }
}

export async function removePenerbangan(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const id = parseId(req.params.id);
    const deleted = await adminRepo.deletePenerbangan(id);
    if (!deleted) throw new ApiError(404, "Jadwal penerbangan tidak ditemukan.");
    sendSuccess(res, 200, "Jadwal penerbangan berhasil dihapus.", null);
  } catch (err) {
    next(err);
  }
}

// --- TARIF ---
export async function getTarif(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const data = await adminRepo.listTarif();
    sendSuccess(res, 200, "Daftar tarif penerbangan.", data);
  } catch (err) {
    next(err);
  }
}

export async function postTarif(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = tarifSchema.parse(req.body);
    const created = await adminRepo.createTarif(input);
    sendSuccess(res, 201, "Tarif berhasil ditambahkan.", created);
  } catch (err) {
    next(err);
  }
}

export async function removeTarif(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const deleted = await adminRepo.deleteTarif(id);
    if (!deleted) throw new ApiError(404, "Tarif tidak ditemukan.");
    sendSuccess(res, 200, "Tarif berhasil dihapus.", null);
  } catch (err) {
    next(err);
  }
}

// --- UPDATE CONTROLLERS (Phase 1A) ---
export async function putBandara(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const input = bandaraSchema.parse(req.body);
    const updated = await adminRepo.updateBandara(id, input);
    if (!updated) throw new ApiError(404, "Bandara tidak ditemukan.");
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "UPDATE_BANDARA",
      "bandara",
      String(id),
      `Memperbarui bandara ${updated.kodeIata}`
    );
    sendSuccess(res, 200, "Bandara berhasil diperbarui.", updated);
  } catch (err) {
    next(err);
  }
}

export async function putMaskapai(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const input = maskapaiSchema.parse(req.body);
    const updated = await adminRepo.updateMaskapai(id, input);
    if (!updated) throw new ApiError(404, "Maskapai tidak ditemukan.");
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "UPDATE_MASKAPAI",
      "maskapai",
      String(id),
      `Memperbarui maskapai ${updated.kodeIata}`
    );
    sendSuccess(res, 200, "Maskapai berhasil diperbarui.", updated);
  } catch (err) {
    next(err);
  }
}

export async function putPesawat(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const input = pesawatSchema.parse(req.body);
    const updated = await adminRepo.updatePesawat(id, input);
    if (!updated) throw new ApiError(404, "Pesawat tidak ditemukan.");
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "UPDATE_PESAWAT",
      "pesawat",
      String(id),
      `Memperbarui pesawat ${updated.noRegistrasi}`
    );
    sendSuccess(res, 200, "Pesawat berhasil diperbarui.", updated);
  } catch (err) {
    next(err);
  }
}

export async function putRute(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const input = ruteSchema.parse(req.body);
    const updated = await adminRepo.updateRute(id, input);
    if (!updated) throw new ApiError(404, "Rute tidak ditemukan.");
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "UPDATE_RUTE",
      "rute",
      String(id),
      `Memperbarui rute ID ${id}`
    );
    sendSuccess(res, 200, "Rute berhasil diperbarui.", updated);
  } catch (err) {
    next(err);
  }
}

export async function putLayanan(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const input = layananTambahanSchema.parse(req.body);
    const updated = await adminRepo.updateLayanan(id, input);
    if (!updated) throw new ApiError(404, "Layanan tambahan tidak ditemukan.");
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "UPDATE_LAYANAN",
      "layanan_tambahan",
      String(id),
      `Memperbarui layanan ${updated.namaLayanan}`
    );
    sendSuccess(res, 200, "Layanan tambahan berhasil diperbarui.", updated);
  } catch (err) {
    next(err);
  }
}

export async function putPenerbangan(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const input = penerbanganSchema.parse(req.body);
    const updated = await adminRepo.updatePenerbangan(id, input);
    if (!updated) throw new ApiError(404, "Penerbangan tidak ditemukan.");
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "UPDATE_PENERBANGAN",
      "penerbangan",
      String(id),
      `Memperbarui penerbangan ${updated.noPenerbangan}`
    );
    sendSuccess(res, 200, "Penerbangan berhasil diperbarui.", updated);
  } catch (err) {
    next(err);
  }
}

export async function putTarif(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const id = parseId(req.params.id);
    const input = tarifSchema.parse(req.body);
    const updated = await adminRepo.updateTarif(id, input);
    if (!updated) throw new ApiError(404, "Tarif tidak ditemukan.");
    await adminRepo.logAdminAudit(
      req.user!.sub,
      "UPDATE_TARIF",
      "tarif_penerbangan",
      String(id),
      `Memperbarui tarif ID ${id}`
    );
    sendSuccess(res, 200, "Tarif berhasil diperbarui.", updated);
  } catch (err) {
    next(err);
  }
}

export async function getOverview(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const data = await adminRepo.getAdminOverview();
    sendSuccess(res, 200, "Ringkasan operasional admin.", data);
  } catch (err) {
    next(err);
  }
}
