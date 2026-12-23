import AuthView from '../../AuthView'

export const metadata = { title: 'Create account · ToolGuard' }
export default function Signup() {
  return <AuthView initial="signup" />
}
