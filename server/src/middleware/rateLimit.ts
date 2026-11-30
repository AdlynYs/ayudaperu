import type { RequestHandler } from "express";
import { HttpError } from "../utils/http.js";

interface Opciones {
  /** Duración de la ventana en milisegundos */
  ventanaMs: number;
  /** Máximo de peticiones por IP dentro de la ventana */
  max: number;
  /** Mensaje que verá el usuario al pasar el límite */
  mensaje: string;
}

/**
 * Límite simple de peticiones por IP (en memoria, sin dependencias extra).
 * Responde 429 con { error } cuando una IP supera `max` peticiones en `ventanaMs`.
 */
export function limitePorIp({ ventanaMs, max, mensaje }: Opciones): RequestHandler {
  const registros = new Map<string, number[]>();

  // Limpia de vez en cuando las IPs que ya no tienen peticiones recientes
  const limpieza = setInterval(() => {
    const ahora = Date.now();
    for (const [ip, tiempos] of registros) {
      const recientes = tiempos.filter((t) => ahora - t < ventanaMs);
      if (recientes.length) registros.set(ip, recientes);
      else registros.delete(ip);
    }
  }, ventanaMs);
  limpieza.unref();

  return (req, res, next) => {
    const ip = req.ip ?? "desconocida";
    const ahora = Date.now();
    const recientes = (registros.get(ip) ?? []).filter((t) => ahora - t < ventanaMs);

    if (recientes.length >= max) {
      const reintentarEn = Math.ceil((recientes[0] + ventanaMs - ahora) / 1000);
      res.setHeader("Retry-After", String(Math.max(1, reintentarEn)));
      next(new HttpError(429, mensaje));
      return;
    }

    recientes.push(ahora);
    registros.set(ip, recientes);
    next();
  };
}
