export function productionConnection(value) {
  const url = new URL(value)
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.pathname.slice(1))
    throw Error('Expected PostgreSQL')
  for (const key of [...url.searchParams.keys()]) {
    if (/^(ssl|uselibpqcompat|options|host|port|service)/i.test(key)) url.searchParams.delete(key)
  }
  return { connectionString: url.href, ssl: { rejectUnauthorized: true }, connectionTimeoutMillis: 10000 }
}
