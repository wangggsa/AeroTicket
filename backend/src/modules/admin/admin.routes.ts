import { Router } from "express";
import { authenticateJwt, authorizeRoles } from "../../middlewares/auth";
import {
  getBandara,
  getKelasKabin,
  getLayanan,
  getMaskapai,
  getOverview,
  getPenerbangan,
  getPesawat,
  getRute,
  getTarif,
  postBandara,
  postLayanan,
  postMaskapai,
  postPenerbangan,
  postPesawat,
  postRute,
  postTarif,
  putBandara,
  putLayanan,
  putMaskapai,
  putPenerbangan,
  putPesawat,
  putRute,
  putTarif,
  removeBandara,
  removeLayanan,
  removeMaskapai,
  removePenerbangan,
  removePesawat,
  removeRute,
  removeTarif,
} from "./admin.controller";

export const adminRouter = Router();

adminRouter.use(authenticateJwt, authorizeRoles("ADMIN"));

adminRouter.get("/overview", getOverview);

adminRouter.get("/bandara", getBandara);
adminRouter.post("/bandara", postBandara);
adminRouter.put("/bandara/:id", putBandara);
adminRouter.delete("/bandara/:id", removeBandara);

adminRouter.get("/maskapai", getMaskapai);
adminRouter.post("/maskapai", postMaskapai);
adminRouter.put("/maskapai/:id", putMaskapai);
adminRouter.delete("/maskapai/:id", removeMaskapai);

adminRouter.get("/pesawat", getPesawat);
adminRouter.post("/pesawat", postPesawat);
adminRouter.put("/pesawat/:id", putPesawat);
adminRouter.delete("/pesawat/:id", removePesawat);

adminRouter.get("/rute", getRute);
adminRouter.post("/rute", postRute);
adminRouter.put("/rute/:id", putRute);
adminRouter.delete("/rute/:id", removeRute);

adminRouter.get("/layanan-tambahan", getLayanan);
adminRouter.post("/layanan-tambahan", postLayanan);
adminRouter.put("/layanan-tambahan/:id", putLayanan);
adminRouter.delete("/layanan-tambahan/:id", removeLayanan);

adminRouter.get("/kelas-kabin", getKelasKabin);

adminRouter.get("/penerbangan", getPenerbangan);
adminRouter.post("/penerbangan", postPenerbangan);
adminRouter.put("/penerbangan/:id", putPenerbangan);
adminRouter.delete("/penerbangan/:id", removePenerbangan);

adminRouter.get("/tarif", getTarif);
adminRouter.post("/tarif", postTarif);
adminRouter.put("/tarif/:id", putTarif);
adminRouter.delete("/tarif/:id", removeTarif);
