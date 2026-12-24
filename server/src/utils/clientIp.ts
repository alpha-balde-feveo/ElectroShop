import type { Request } from "express";
import { ipKeyGenerator } from "express-rate-limit";

/**
 * Clé de limitation par visiteur. Render place Cloudflare et ses propres
 * proxys devant l'API : req.ip peut y être l'adresse d'un proxy partagé par
 * plusieurs clients. Cloudflare écrase CF-Connecting-IP, donc un visiteur ne
 * peut pas le falsifier. Hors de Render, cet en-tête n'est pas fiable : ignoré.
 */
export function clientIpKey(req: Request): string {
  const cf = process.env.RENDER ? req.get("cf-connecting-ip") : undefined;
  return ipKeyGenerator(cf ?? req.ip ?? "");
}
