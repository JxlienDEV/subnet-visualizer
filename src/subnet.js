// Core IPv4 math. No browser or server code in here, so both can use it.
//
// An IPv4 address is just one 32-bit number, written as four blocks of 8 bits.
// JavaScript treats the result of bit operations as signed, so large addresses
// would turn negative. ">>> 0" converts them back to a positive number.

/** Turns "192.168.0.1" into a 32-bit number. Throws if the text is not valid. */
export function parseIp(text) {
  const parts = text.trim().split('.');
  // Leading zeros like "010" are rejected, because some systems read them as octal.
  const valid = parts.length === 4
    && parts.every((part) => /^(0|[1-9]\d{0,2})$/.test(part) && Number(part) <= 255);
  if (!valid) throw new Error(`Invalid IPv4 address: "${text}"`);

  return parts.reduce((ip, part) => ip * 256 + Number(part), 0);
}

/** Turns a 32-bit number back into "192.168.0.1". */
export function formatIp(ip) {
  return [24, 16, 8, 0].map((shift) => (ip >>> shift) & 255).join('.');
}

/** Returns the address as a string of 32 zeros and ones. */
export function toBits(ip) {
  return ip.toString(2).padStart(32, '0');
}

/** Returns the subnet mask for a prefix, e.g. 24 gives 255.255.255.0. */
export function prefixToMask(prefix) {
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    throw new Error(`Invalid prefix: ${prefix}`);
  }
  // Shifting by 32 does nothing in JavaScript, so /0 needs its own case.
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

/** First address of the subnet: all host bits are 0. */
export function networkAddress(ip, prefix) {
  return (ip & prefixToMask(prefix)) >>> 0;
}

/** Last address of the subnet: all host bits are 1. */
export function broadcastAddress(ip, prefix) {
  return (ip | ~prefixToMask(prefix)) >>> 0;
}

/** Number of addresses in the subnet, including network and broadcast. */
export function countAddresses(prefix) {
  return 2 ** (32 - prefix);
}

/**
 * Takes "192.168.178.42/24" and returns everything the page and the API show.
 * Normally the first and last address are reserved for network and broadcast.
 * /31 (a link between two routers) and /32 (a single host) are exceptions
 * where every address is usable.
 */
export function describeSubnet(cidr) {
  const [, address, prefixText] = cidr.trim().match(/^([^/]+)\/(\d{1,2})$/) ?? [];
  if (!address) throw new Error(`Expected an address like 192.168.0.1/24, got "${cidr}"`);

  const ip = parseIp(address);
  const prefix = Number(prefixText);
  const network = networkAddress(ip, prefix);
  const broadcast = broadcastAddress(ip, prefix);
  const reserved = prefix >= 31 ? 0 : 1;

  return {
    address: formatIp(ip),
    prefix,
    mask: formatIp(prefixToMask(prefix)),
    network: formatIp(network),
    broadcast: formatIp(broadcast),
    firstHost: formatIp(network + reserved),
    lastHost: formatIp(broadcast - reserved),
    usableHosts: countAddresses(prefix) - 2 * reserved,
    bits: toBits(ip),
  };
}
