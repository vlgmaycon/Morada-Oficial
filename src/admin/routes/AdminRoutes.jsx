
import React from "react";
import {
  Navigate,
  Routes,
  Route,
} from "react-router-dom";

import AdminLayout from "@/admin/components/AdminLayout";

import AdminCadastros from "@/admin/pages/AdminCadastros";
import AdminEntregas from "@/admin/pages/AdminEntregas";
import AdminReservas from "@/admin/pages/AdminReservas";
import AdminConta from "@/admin/pages/AdminConta";
import AdminSeguranca from "@/admin/pages/AdminSegurança";
import AdminComunicados from "@/admin/pages/AdminComunicados";
import AdminFinanceiro from "@/admin/pages/AdminFinanceiro";

import useAuth from "@/auth/AuthContext";

/* =========================================================
   PERFIS AUTORIZADOS
========================================================= */

const PERFIS_OPERACIONAIS = [
  "admin",
  "sindico",
  "portaria",
];

const PERFIS_COMUNICADOS = [
  "sindico",
  "portaria",
];

const PERFIL_FINANCEIRO = [
  "financeiro",
];

/* =========================================================
   DESTINO CONFORME O PERFIL
========================================================= */

function DestinoAdmin() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  if (user.role === "financeiro") {
    return (
      <Navigate
        to="/admin/financeiro"
        replace
      />
    );
  }

  if (PERFIS_OPERACIONAIS.includes(user.role)) {
    return (
      <Navigate
        to="/admin"
        replace
      />
    );
  }

  return (
    <Navigate
      to="/login"
      replace
    />
  );
}

/* =========================================================
   PÁGINAS PROVISÓRIAS
========================================================= */

function AdminEmConstrucao({
  titulo = "Área Administrativa",
}) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-8 shadow-xl backdrop-blur-2xl">
      <h1 className="text-2xl font-semibold text-white">
        {titulo}
      </h1>

      <p className="mt-2 text-sm text-white/55">
        Esta funcionalidade será desenvolvida nas próximas etapas.
      </p>
    </div>
  );
}

/* =========================================================
   PROTEÇÃO DAS ROTAS POR PERFIL
========================================================= */

function RotaProtegida({
  perfis,
  children,
}) {
  const { user } = useAuth();

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  if (!perfis.includes(user.role)) {
    return <DestinoAdmin />;
  }

  return children;
}

/* =========================================================
   ROTAS ADMINISTRATIVAS
========================================================= */

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>

        {/* =================================================
            INÍCIO
            SOMENTE PORTARIA, SÍNDICO E ADMIN
        ================================================= */}

        <Route
          index
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminEmConstrucao titulo="Início" />
            </RotaProtegida>
          }
        />

        {/* =================================================
            MORADORES
        ================================================= */}

        <Route
          path="cadastros"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminCadastros />
            </RotaProtegida>
          }
        />

        {/* =================================================
            ENTREGAS
        ================================================= */}

        <Route
          path="entregas"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminEntregas />
            </RotaProtegida>
          }
        />

        {/* =================================================
            RESERVAS
        ================================================= */}

        <Route
          path="reservas"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminReservas />
            </RotaProtegida>
          }
        />

        {/* =================================================
            COMUNICADOS
        ================================================= */}

        <Route
          path="comunicacao"
          element={
            <RotaProtegida perfis={PERFIS_COMUNICADOS}>
              <AdminComunicados />
            </RotaProtegida>
          }
        />

        {/* =================================================
            REGRAS
        ================================================= */}

        <Route
          path="regras"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminEmConstrucao titulo="Regras" />
            </RotaProtegida>
          }
        />

        {/* =================================================
            SEGURANÇA
        ================================================= */}

        <Route
          path="seguranca"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminSeguranca />
            </RotaProtegida>
          }
        />

        {/* =================================================
            CONTA
        ================================================= */}

        <Route
          path="conta"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminConta />
            </RotaProtegida>
          }
        />

        {/* =================================================
            FINANCEIRO
            EXCLUSIVO DO PERFIL FINANCEIRO
        ================================================= */}

        <Route
          path="financeiro"
          element={
            <RotaProtegida perfis={PERFIL_FINANCEIRO}>
              <AdminFinanceiro />
            </RotaProtegida>
          }
        />

        {/* =================================================
            ROTAS NÃO ENCONTRADAS
        ================================================= */}

        <Route
          path="*"
          element={<DestinoAdmin />}
        />

      </Route>
    </Routes>
  );
}
