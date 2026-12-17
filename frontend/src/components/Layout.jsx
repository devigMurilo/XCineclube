import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  CalendarDays,
  DoorOpen,
  Film,
  Menu,
  QrCode,
  Ticket,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { FormAlert } from './FieldError';

export function Layout() {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const bannerError = location.state?.error;

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const navLinkClass = ({ isActive }) => `nav-link ${isActive ? 'active' : ''}`;

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand" aria-label="XCineclube — Página inicial">
            <svg
              className="brand-logo-svg"
              viewBox="0 0 202 38"
              height="34"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="XCineclube"
            >
              <path d="M3 3H12.5L33 35H23.5L3 3Z" fill="#e10000" />
              <path d="M23.5 3H33L24.25 16.66L19.5 9.24L23.5 3Z" fill="#e10000" />
              <path d="M11.75 21.34L16.5 28.76L12.5 35H3L11.75 21.34Z" fill="#e10000" />
              <text
                x="43"
                y="27"
                fill="#ffffff"
                fontFamily="'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
                fontWeight="800"
                fontSize="22"
                letterSpacing="0.06em"
              >
                CINECLUBE
              </text>
            </svg>
          </Link>

          <button
            type="button"
            className="nav-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Navegação principal">
            {!isAdmin && (
              <>
                <NavLink to="/" end className={navLinkClass}>
                  <Film size={16} />
                  Em cartaz
                </NavLink>
                <NavLink to="/programacao" className={navLinkClass}>
                  <CalendarDays size={16} />
                  Programação
                </NavLink>
              </>
            )}

            {isAuthenticated && !isAdmin && (
              <NavLink to="/ingressos" className={navLinkClass}>
                <Ticket size={16} />
                Meus ingressos
              </NavLink>
            )}

            {isAdmin && (
              <>
                <NavLink to="/admin/validar" className={navLinkClass}>
                  <QrCode size={16} />
                  Validar ingresso
                </NavLink>
                <NavLink to="/admin/sessoes" className={navLinkClass}>
                  <CalendarDays size={16} />
                  Sessões
                </NavLink>
                <NavLink to="/admin/filmes" className={navLinkClass}>
                  <Film size={16} />
                  Filmes
                </NavLink>
                <NavLink to="/admin/salas" className={navLinkClass}>
                  <DoorOpen size={16} />
                  Salas
                </NavLink>
              </>
            )}

            {isAuthenticated ? (
              <NavLink to="/perfil" className={navLinkClass}>
                <User size={16} />
                {user?.nome?.split(' ')[0] || 'Perfil'}
              </NavLink>
            ) : (
              <>
                <NavLink to="/login" className={navLinkClass}>
                  Entrar
                </NavLink>
                <NavLink to="/cadastro" className={({ isActive }) => `nav-link nav-link-cta ${isActive ? 'active' : ''}`}>
                  Criar conta
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="main-content">
        <div className="container">
          {bannerError && (
            <div style={{ marginBottom: '1.25rem' }}>
              <FormAlert type="error" message={bannerError} />
            </div>
          )}
          <Outlet />
        </div>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>XCineclube — Sessões comentadas e cinema independente</span>
          <span>
            <Link to="/programacao" style={{ color: 'var(--text-secondary)' }}>
              Ver programação completa
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
