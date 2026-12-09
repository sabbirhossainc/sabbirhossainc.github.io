declare const ownerBrand: unique symbol;

/**
 * Proof that requireOwner() passed: GitHub id matched and a fresh second
 * factor is on the session. Writers take an Owner, so a public code path
 * cannot call them. Only "@portfolio/portfolio-sdk/internal" can mint one.
 */
export type Owner = { readonly id: string; readonly [ownerBrand]: true };

export const mintOwner = (userId: string): Owner => ({ id: userId }) as Owner;
