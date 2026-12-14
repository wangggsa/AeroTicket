import { Router, type NextFunction, type Response } from "express";
import { query } from "../../config/db";
import { authenticateJwt, type AuthenticatedRequest } from "../../middlewares/auth";
import { ApiError } from "../../shared/errors";
import { sendSuccess } from "../../shared/response";

export const notificationsRouter = Router();

notificationsRouter.use(authenticateJwt);

notificationsRouter.get(
  "/",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const result = await query<{
        id_notifikasi: number;
        judul: string;
        pesan: string;
        kategori: string;
        referensi_kode: string | null;
        is_read: boolean;
        created_at: Date;
      }>(
        `SELECT id_notifikasi, judul, pesan, kategori, referensi_kode, is_read, created_at
           FROM notifikasi
          WHERE id_pengguna = $1
          ORDER BY created_at DESC
          LIMIT 50`,
        [req.user!.sub]
      );
      sendSuccess(
        res,
        200,
        "Daftar notifikasi.",
        result.rows.map((r) => ({
          idNotifikasi: r.id_notifikasi,
          judul: r.judul,
          pesan: r.pesan,
          kategori: r.kategori,
          referensiKode: r.referensi_kode,
          isRead: r.is_read,
          createdAt: r.created_at.toISOString(),
        }))
      );
    } catch (err) {
      next(err);
    }
  }
);

notificationsRouter.patch(
  "/:id/read",
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const id = Number(rawId);
      if (!Number.isInteger(id) || id <= 0) {
        throw new ApiError(400, "ID notifikasi tidak valid.");
      }
      const result = await query(
        `UPDATE notifikasi SET is_read = TRUE WHERE id_notifikasi = $1 AND id_pengguna = $2`,
        [id, req.user!.sub]
      );
      if ((result.rowCount ?? 0) === 0) {
        throw new ApiError(404, "Notifikasi tidak ditemukan.");
      }
      sendSuccess(res, 200, "Notifikasi ditandai sudah dibaca.", null);
    } catch (err) {
      next(err);
    }
  }
);
