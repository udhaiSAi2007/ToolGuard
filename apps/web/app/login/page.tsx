import AuthView from '../../AuthView'

export const metadata = { title: 'Sign in · ToolGuard' }
export default function Login() {
  return <AuthView initial="login" />
}
