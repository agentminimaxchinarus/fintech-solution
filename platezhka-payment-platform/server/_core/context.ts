import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";

export async function createContext({ req, res }: CreateExpressContextOptions) {
  return {
    req,
    res,
    user: null as any,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
