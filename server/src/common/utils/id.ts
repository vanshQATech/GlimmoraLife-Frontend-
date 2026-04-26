const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // skip ambiguous chars

export function shortId(len = 5): string {
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return out;
}

export function applicationId(): string {
  return `APP-${shortId(5)}`;
}

export function proposalId(): string {
  return `PROP-${shortId(5)}`;
}

export function claimId(): string {
  return `CLM-${shortId(5)}`;
}
