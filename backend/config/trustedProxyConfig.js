const net = require('node:net');

const getTrustedProxyAddresses = (value = process.env.TRUST_PROXY_CIDRS) => {
  if (!value?.trim()) return false;

  const entries = value.split(',').map((entry) => entry.trim());
  if (entries.some((entry) => !entry)) {
    throw new Error('TRUST_PROXY_CIDRS must be a comma-separated list of proxy IP addresses or CIDRs');
  }

  for (const entry of entries) {
    const [address, mask, ...extra] = entry.split('/');
    const family = net.isIP(address);
    const maxMask = family === 4 ? 32 : family === 6 ? 128 : 0;
    const minMask = family === 4 ? 24 : family === 6 ? 64 : 0;
    if (!family || extra.length || (mask !== undefined && (!/^\d+$/.test(mask) || Number(mask) < minMask || Number(mask) > maxMask))) {
      throw new Error('TRUST_PROXY_CIDRS entries must be proxy IPs or narrow CIDRs (/24 or narrower for IPv4, /64 or narrower for IPv6); named and wildcard trust settings are not allowed');
    }
  }

  return entries;
};

module.exports = getTrustedProxyAddresses;
