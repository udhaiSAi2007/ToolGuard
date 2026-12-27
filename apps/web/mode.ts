export const hosted = process.env.NEXT_PUBLIC_HOSTED === '1'
export const productionOrigin = 'https://toolguard-rho.vercel.app'
export function inBrowserDemo() {
  return browserDemo || (hosted && location.pathname === '/demo')
}
export const browserDemo = process.env.NEXT_PUBLIC_BROWSER_DEMO === '1'
