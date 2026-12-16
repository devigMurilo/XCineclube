import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AdminRoute, ProtectedRoute } from './components/ProtectedRoute';

import { CadastroPage } from './pages/auth/CadastroPage';
import { LoginPage } from './pages/auth/LoginPage';
import { PerfilPage } from './pages/auth/PerfilPage';
import { AlterarSenhaPage } from './pages/auth/AlterarSenhaPage';

import { EmCartazPage } from './pages/EmCartazPage';
import { FilmeDetalhePage } from './pages/FilmeDetalhePage';
import { ProgramacaoPage } from './pages/ProgramacaoPage';
import { ReservarPage } from './pages/ReservarPage';
import { MeusIngressosPage } from './pages/MeusIngressosPage';
import { IngressoPage } from './pages/IngressoPage';
import { NotFoundPage } from './pages/NotFoundPage';

import { ValidarIngressoPage } from './pages/admin/ValidarIngressoPage';
import { AdminSessoesPage } from './pages/admin/AdminSessoesPage';
import { AdminSessaoReservasPage } from './pages/admin/AdminSessaoReservasPage';
import { AdminSessaoFormPage } from './pages/admin/AdminSessaoFormPage';
import { AdminFilmesPage } from './pages/admin/AdminFilmesPage';
import { AdminFilmeFormPage } from './pages/admin/AdminFilmeFormPage';
import { AdminSalasPage } from './pages/admin/AdminSalasPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Rotas públicas (Visitante e todos) */}
        <Route path="/" element={<EmCartazPage />} />
        <Route path="/filmes/:id" element={<FilmeDetalhePage />} />
        <Route path="/programacao" element={<ProgramacaoPage />} />
        <Route path="/sessoes/:id/reservar" element={<ReservarPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<CadastroPage />} />

        {/* Rotas protegidas (Qualquer utilizador logado) */}
        <Route element={<ProtectedRoute />}>
          <Route path="/perfil" element={<PerfilPage />} />
          <Route path="/perfil/senha" element={<AlterarSenhaPage />} />
          <Route path="/ingressos" element={<MeusIngressosPage />} />
          <Route path="/ingressos/:id" element={<IngressoPage />} />
        </Route>

        {/* Rotas de administrador (Parte B - protegidas por is_staff) */}
        <Route element={<AdminRoute />}>
          <Route path="/admin/validar" element={<ValidarIngressoPage />} />
          <Route path="/admin/sessoes" element={<AdminSessoesPage />} />
          <Route path="/admin/sessoes/nova" element={<AdminSessaoFormPage />} />
          <Route path="/admin/sessoes/:id/editar" element={<AdminSessaoFormPage />} />
          <Route path="/admin/sessoes/:id/reservas" element={<AdminSessaoReservasPage />} />
          <Route path="/admin/filmes" element={<AdminFilmesPage />} />
          <Route path="/admin/filmes/novo" element={<AdminFilmeFormPage />} />
          <Route path="/admin/filmes/:id/editar" element={<AdminFilmeFormPage />} />
          <Route path="/admin/salas" element={<AdminSalasPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
