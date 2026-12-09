/**
 * Text that can't be a phone number. The site has no phone anywhere (D56),
 * so free-text fields the public sees refuse one.
 */
const PHONE = /(?:\+?88)?0?1[3-9]\d{2}[\s-]?\d{3}[\s-]?\d{3}\b|\+\d[\d\s-]{8,}\d/;
export const containsPhone = (s: string) => PHONE.test(s);
