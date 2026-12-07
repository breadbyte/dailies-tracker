// src/lib/game-data/regions/regions.ts
import { z } from 'zod';

// Region codes are the shared app vocabulary; vendor server names are mapped elsewhere.
export const REGIONS = [
  'global', 'na', 'sa', 'eu', 'jp', 'kr', 'cn', 'tw', 'hk', 'mo',
  'sea', 'apac', 'asia', 'oceania',
  'en' // English-language server, geography unspecified upstream
] as const;
export const regionSchema = z.enum(REGIONS);
export type Region = z.infer<typeof regionSchema>;

const REGION_GROUPS: Partial<Record<Region, readonly Region[]>> = {
  asia: ['sea', 'apac', 'jp', 'kr', 'tw']
};

export function regionMatches(regions: readonly Region[] | undefined, region: Region): boolean {
  return regions?.some(
    (candidate) => candidate === region || REGION_GROUPS[region]?.includes(candidate)
  ) ?? false;
}

export const serverKindSchema = z.enum(['platform', 'operator']);
export type ServerKind = z.infer<typeof serverKindSchema>;

export const serverMetaSchema = z.object({
  regions: z.array(regionSchema).readonly(),
  kind: serverKindSchema.optional()
});
export type ServerMeta = z.infer<typeof serverMetaSchema>;