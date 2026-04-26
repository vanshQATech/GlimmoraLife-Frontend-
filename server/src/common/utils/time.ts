/** Convert a Date (or null) into the millisecond-epoch number the frontend expects. */
export const toMs = (d: Date | null | undefined): number | undefined =>
  d ? d.getTime() : undefined;

export const toMsRequired = (d: Date): number => d.getTime();
