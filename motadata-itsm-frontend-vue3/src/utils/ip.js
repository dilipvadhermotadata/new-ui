// A range wider than this is rejected at input — it is a filter, not a subnet scan.
export const MAX_IPS_IN_RANGE = 255

const IPV4_REGEX =
  /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/

export function isIpV4(value) {
  return typeof value === 'string' && IPV4_REGEX.test(value)
}

// Octet-wise so ordering is numeric: 192.168.9.1 sorts before 192.168.10.1,
// which a plain string compare gets backwards.
export function ipToLong(ip) {
  return ip.split('.').reduce((acc, octet) => acc * 256 + Number(octet), 0)
}

// Inclusive on both ends — "IP Range between 192.168.1.1 and 192.168.1.100" matches
// both edges. Returns false when any input is not a full IPv4 address, so callers
// never have to pre-validate.
export function isIpInRange(ip, startIp, endIp) {
  if (!isIpV4(ip) || !isIpV4(startIp) || !isIpV4(endIp)) {
    return false
  }
  const target = ipToLong(ip)
  return target >= ipToLong(startIp) && target <= ipToLong(endIp)
}
