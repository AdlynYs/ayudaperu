import type { RequestHandler } from "express";
import type { ZodTypeAny, z } from "zod";

/**
 * Valida req.body / req.query / req.params con Zod y guarda el resultado
 * en res.locals.body / res.locals.query / res.locals.params.
 */
export function validate<
  B extends ZodTypeAny | undefined = undefined,
  Q extends ZodTypeAny | undefined = undefined,
  P extends ZodTypeAny | undefined = undefined,
>(schemas: { body?: B; query?: Q; params?: P }): RequestHandler {
  return (req, res, next) => {
    if (schemas.body) res.locals.body = schemas.body.parse(req.body ?? {});
    if (schemas.query) res.locals.query = schemas.query.parse(req.query ?? {});
    if (schemas.params) res.locals.params = schemas.params.parse(req.params ?? {});
    next();
  };
}

export type Infer<T extends ZodTypeAny> = z.infer<T>;
