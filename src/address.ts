const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const ACCOUNT_VERSION = 6 << 3; // "G"

function crc16(bytes: Uint8Array): number {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc;
}

/**
 * True for a real Stellar account address (`G…`). It checks the built-in
 * checksum, so one mistyped character is caught before a prize is sent to it.
 */
export function isStellarAccountAddress(address: string): boolean {
  if (!/^G[A-Z2-7]{55}$/.test(address)) return false;
  const bytes = new Uint8Array(35);
  let buffer = 0;
  let bits = 0;
  let index = 0;
  for (const character of address) {
    buffer = ((buffer << 5) | BASE32.indexOf(character)) & 0xfff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes[index] = (buffer >> bits) & 0xff;
      index += 1;
    }
  }
  return bytes[0] === ACCOUNT_VERSION && crc16(bytes.subarray(0, 33)) === (bytes[33] | (bytes[34] << 8));
}
