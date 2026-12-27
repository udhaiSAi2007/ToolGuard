import path from 'node:path'
const hosted =
  process.env.VERCEL === '1' &&
  process.env.VERCEL_ENV === 'production' &&
  !!process.env.DATABASE_URL &&
  !!process.env.GITHUB_CLIENT_ID &&
  !!process.env.GITHUB_CLIENT_SECRET &&
  (process.env.BETTER_AUTH_SECRET?.length ?? 0) >= 32
const browserDemo = !hosted && (process.env.VERCEL === '1' || process.env.TOOLGUARD_BROWSER_DEMO === '1')
export default {
  env: { NEXT_PUBLIC_HOSTED: hosted ? '1' : '0', NEXT_PUBLIC_BROWSER_DEMO: browserDemo ? '1' : '0' },
  async redirects() {
    return browserDemo
      ? ['/login', '/signup', '/desk'].map((source) => ({ source, destination: '/demo', permanent: false }))
      : []
  },
  experimental: { cpus: 2 },
  devIndicators: false,
  poweredByHeader: false,
  turbopack: { root: path.resolve(import.meta.dirname, '../..') },
  outputFileTracingRoot: path.resolve(import.meta.dirname, '../..'),
  outputFileTracingIncludes: {
    '/api/files': [
      '../../packages/uploads/extract.mjs',
      '../../node_modules/{yauzl,pend,fast-xml-parser,fast-xml-builder,@nodable/entities,anynum,strnum,xml-naming,csv-parse,is-unsafe,path-expression-matcher}/**/*',
      '../../node_modules/pdfjs-dist/legacy/build/pdf*.mjs',
      '../../node_modules/@napi-rs/canvas*/**/*',
    ],
  },
  serverExternalPackages: ['kysely', 'pg', 'better-auth', 'pdfjs-dist', 'nodemailer', 'yauzl'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline'" +
              (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '') +
              "; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
    ]
  },
}
