// src/lib/regions/server-map.ts
import type { Region, ServerKind, ServerMeta } from './regions';

const r = (regions: Region[], kind?: ServerKind): ServerMeta => ({ regions, kind });

/** Key = exact raw `server` string from the vendor dataset. */
export const SERVER_META: Record<string, ServerMeta> = {
  // --- global / language
  'Global': r(['global']),
  'GMS': r(['global']),                       // Global MapleStory
  'EN': r(['en']),
  'EU/Global': r(['eu', 'global']),
  'US & Other Regions': r(['na', 'global']),

  // --- Americas
  'NA': r(['na']), 'US': r(['na']), 'North America': r(['na']),
  'North America (UTC-4)': r(['na']), 'North America (UTC-7)': r(['na']),
  'NA East': r(['na']), 'NA West': r(['na']),
  'America (East)': r(['na']), 'America (West)': r(['na']),
  'America': r(['na', 'sa']), 'Americas': r(['na', 'sa']), 'AM': r(['na', 'sa']),
  'West': r(['na', 'sa']),
  'South America': r(['sa']), 'LA': r(['sa']),
  'Americas & Oceania': r(['na', 'sa', 'oceania']),
  'Americas / Europe': r(['na', 'sa', 'eu']),
  'EU & NA': r(['eu', 'na']), 'NA and EU': r(['eu', 'na']),

  // --- Europe
  'EU': r(['eu']), 'Europe': r(['eu']), 'EU Central': r(['eu']), 'EU West': r(['eu']),

  // --- East Asia
  'JP': r(['jp']), 'Japan': r(['jp']),
  'KR': r(['kr']), 'Korea': r(['kr']),
  'CN': r(['cn']), 'China': r(['cn']),
  'TW': r(['tw']), 'Taiwan': r(['tw']),
  'TW,HK,MO': r(['tw', 'hk', 'mo']),
  'HMT': r(['hk', 'mo', 'tw']),
  'CN & TW': r(['cn', 'tw']),
  'China & Taiwain': r(['cn', 'tw']),         // sic from upstream (typo), kept as key
  'CN & EN': r(['cn', 'en']),
  'EN & JP': r(['en', 'jp']),
  'East Asia': r(['apac']),                   // verify (Diablo Immortal, GMT-9)

  // --- SEA / APAC / Oceania
  'SEA': r(['sea']), 'Indonesia': r(['sea']), 'SG': r(['sea']),
  'Asia': r(['apac']), 'APAC': r(['apac']),
  'Asia Pacific': r(['apac']), 'Asia-Pacific': r(['apac']),
  'Asia & Southeast Asia': r(['apac', 'sea']),
  'Oceania': r(['oceania']), 'OC': r(['oceania']),

  // --- non-geographic (GFL2 regional operator, device-specific server)
  'Haoplay Global': r(['global'], 'operator'),
  'Haoplay Asia': r(['apac'], 'operator'),
  'Haoplay Japan': r(['jp'], 'operator'),
  'Haoplay Korea': r(['kr'], 'operator'),
  'Darkwinter': r(['global'], 'operator'),    // verify
  'Switch': r([], 'platform')
};