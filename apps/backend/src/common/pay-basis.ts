export const PAY_BASES = ['monthly', 'daily', 'hourly'] as const;

export type PayBasis = (typeof PAY_BASES)[number];
