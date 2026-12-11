import { Link, NavLink, Outlet } from 'react-router-dom'

export default function AppLayout() {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" to="/">Mock Interview</Link>
          <nav className="site-nav" aria-label="Main navigation">
            <NavLink to="/" end>Overview</NavLink>
            <NavLink to="/speech-practice">Speech practice</NavLink>
            <NavLink to="/login">Sign in</NavLink>
            <NavLink to="/register">Register</NavLink>
            <NavLink to="/profile">Profile</NavLink>
            <NavLink to="/interview/setup">Interview setup</NavLink>
            <NavLink to="/interview/history">History</NavLink>
          </nav>
        </div>
      </header>
      <main className="page" id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  )
}

