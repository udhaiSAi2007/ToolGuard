import { gateway } from './server'

const server = gateway(process.env.GATEWAY_SECRET ?? '', process.env.APP_MODE ?? 'demo')
const port = process.env.TOOLGUARD_E2E === '1' ? 3102 : 3101
server.listen(port, '127.0.0.1', () => {
  console.log(
    JSON.stringify({ service: 'gateway', mode: 'simulated-tools', address: '127.0.0.1', port }),
  )
})
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)))
