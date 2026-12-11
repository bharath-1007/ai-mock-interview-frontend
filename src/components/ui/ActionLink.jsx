import { Link } from 'react-router-dom'

export default function ActionLink({ to, children }) {
  return <Link className="action-link" to={to}>{children}</Link>
}
