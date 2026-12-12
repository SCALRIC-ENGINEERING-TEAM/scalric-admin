const toInt = (ip: string): number | null => {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255))
    return null;
  return ((parts[0]! << 24) | (parts[1]! << 16) | (parts[2]! << 8) | parts[3]!) >>> 0;
};

/** Whether an address matches one of the exact addresses or IPv4 ranges (a.b.c.d/nn) listed. */
export function ipAllowed(address: string, allowed: readonly string[]): boolean {
  const ip = address.replace(/^::ffff:/, '');
  const value = toInt(ip);
  return allowed.some((entry) => {
    const [base, bits] = entry.split('/');
    if (bits === undefined) return entry === ip || (ip === '::1' && entry === '127.0.0.1');
    const prefix = Number(bits);
    const baseValue = toInt(base ?? '');
    if (
      value === null ||
      baseValue === null ||
      !Number.isInteger(prefix) ||
      prefix < 0 ||
      prefix > 32
    ) {
      return false;
    }
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    return (value & mask) === (baseValue & mask);
  });
}
