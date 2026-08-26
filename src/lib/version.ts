/** Application version + release metadata (single source of truth for /about,
 *  Parent Mode, backups, diagnostics, and the release manifest). */
import { SCHEMA_VERSION } from "@/lib/data/schema";

export const APP_VERSION = "0.1.0";
export const RELEASE_TYPE = "local-pilot-rc";
export const STORAGE_SCHEMA_VERSION = SCHEMA_VERSION;
export const CONTENT_VERSION = 1;

/** Local-pilot feature status, shown honestly on /about and /settings/privacy. */
export const FEATURE_STATUS = {
  dataMode: "local" as const,
  liveAi: "disabled" as const,
  cloud: "disabled" as const,
  externalAnalytics: "absent" as const,
};
