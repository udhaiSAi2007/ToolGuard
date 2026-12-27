import path from 'node:path'
const browserDemo = process.env.VERCEL === '1' || process.env.TOOLGUARD_BROWSER_DEMO === '1'
export default {
  env: { NEXT_PUBLIC_BROWSER_DEMO: browserDemo ? '1' : '0' },
  async redirects() {
    return browserDemo
      ? ['/login', '/signup', '/desk'].map(source => ({ source, destination: '/demo', permanent: false }))
      : []
  },
  experimental:{cpus:2},
  devIndicators:false, poweredByHeader:false,
  turbopack:{root:path.resolve(import.meta.dirname,'../..')},
  outputFileTracingRoot:path.resolve(import.meta.dirname,'../..'),
  serverExternalPackages:['pg','better-auth','pdfjs-dist','nodemailer','yauzl'],
  async headers(){return [{source:'/:path*',headers:[
    {key:'X-Content-Type-Options',value:'nosniff'},
    {key:'Referrer-Policy',value:'no-referrer'},
    {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},
    {key:'Content-Security-Policy',value:"default-src 'self'; script-src 'self' 'unsafe-inline'"+(process.env.NODE_ENV==='development'?" 'unsafe-eval'":"")+"; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"},
  ]}]}
}
