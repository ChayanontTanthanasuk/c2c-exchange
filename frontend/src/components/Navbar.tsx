import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <div className="container">
        <Link to="/" className="nav-logo">C2C Exchange</Link>

        <div className="nav-links">
          <NavLink to="/" end className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            Marketplace
          </NavLink>
          <NavLink to="/tester" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            API Test
          </NavLink>
          {user && (
            <>
              <NavLink to="/wallets" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                Wallets
              </NavLink>
              <NavLink to="/orders" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                Orders
              </NavLink>
              <NavLink to="/ads/create" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                + Post Ad
              </NavLink>
            </>
          )}
        </div>

        <div className="nav-auth">
          {user ? (
            <div className="flex items-center gap-8">
              <span className="text-muted">{user.username}</span>
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
            </div>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
