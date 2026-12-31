const STROOPS_PER_XLM = 10_000_000n;

/** Turns stroops into a plain XLM amount without floating point: "15000000" is "1.5". */
export function stroopsToXlm(stroops: string | bigint): string {
  const value = typeof stroops === "bigint" ? stroops : BigInt(requireInteger(stroops));
  const sign = value < 0n ? "-" : "";
  const absolute = value < 0n ? -value : value;
  const fraction = (absolute % STROOPS_PER_XLM).toString().padStart(7, "0").replace(/0+$/, "");
  return `${sign}${absolute / STROOPS_PER_XLM}${fraction ? `.${fraction}` : ""}`;
}

/** Turns a decimal XLM amount into stroops. Rejects anything finer than one stroop. */
export function xlmToStroops(xlm: string): bigint {
  const match = /^(\d+)(?:\.(\d{1,7}))?$/.exec(xlm.trim());
  if (!match) throw new Error("An XLM amount must be a decimal number with at most 7 decimal places.");
  return BigInt(match[1]) * STROOPS_PER_XLM + BigInt((match[2] ?? "").padEnd(7, "0"));
}

function requireInteger(value: string): string {
  if (!/^-?\d+$/.test(value)) throw new Error("Stroops must be a whole number.");
  return value;
}
