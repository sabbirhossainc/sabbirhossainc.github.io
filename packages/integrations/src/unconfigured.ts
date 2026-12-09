import type { Otp, RepoProvider, StorageProvider } from "@portfolio/portfolio-sdk";
import { DomainError } from "@portfolio/portfolio-sdk";

/**
 * Stand-ins for adapters that arrive in later phases. Each fails loudly with
 * a clear message instead of pretending to work.
 */
const notYet = (what: string, phase: string) => () => {
  throw new DomainError("FORBIDDEN", `${what} is not configured yet (${phase})`);
};

export const unconfiguredStorage: StorageProvider = {
  put: async () => notYet("Media storage", "set BLOB_READ_WRITE_TOKEN")(),
  remove: async () => notYet("Media storage", "set BLOB_READ_WRITE_TOKEN")(),
  read: async () => null,
};

export const unconfiguredRepos: RepoProvider = {
  listRepos: async () => notYet("GitHub import", "Phase 9")(),
  getRepo: async () => notYet("GitHub import", "Phase 9")(),
};

export const unconfiguredOtp: Otp = {
  generateSecret: notYet("TOTP", "Phase 8"),
  verify: notYet("TOTP", "Phase 8"),
  keyUri: notYet("TOTP", "Phase 8"),
};
