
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

function RotaProtegida({ perfis, children }) {
  const { user } = useAuth();

  if (!user || !perfis.includes(user.role)) {
    return (
      <Navigate
        to="/admin"
        replace
      />
    );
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

        {/* INÍCIO */}

        <Route
          index
          element={
            <AdminEmConstrucao titulo="Início" />
          }
        />

        {/* MORADORES */}

        <Route
          path="cadastros"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminCadastros />
            </RotaProtegida>
          }
        />

        {/* ENTREGAS */}

        <Route
          path="entregas"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminEntregas />
            </RotaProtegida>
          }
        />

        {/* RESERVAS */}

        <Route
          path="reservas"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminReservas />
            </RotaProtegida>
          }
        />

        {/* COMUNICADOS */}

        <Route
          path="comunicacao"
          element={
            <RotaProtegida perfis={PERFIS_COMUNICADOS}>
              <AdminComunicados />
            </RotaProtegida>
          }
        />

        {/* REGRAS */}

        <Route
          path="regras"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminEmConstrucao titulo="Regras" />
            </RotaProtegida>
          }
        />

        {/* SEGURANÇA */}

        <Route
          path="seguranca"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminSeguranca />
            </RotaProtegida>
          }
        />

        {/* CONTA */}

        <Route
          path="conta"
          element={
            <RotaProtegida perfis={PERFIS_OPERACIONAIS}>
              <AdminConta />
            </RotaProtegida>
          }
        />

        {/* FINANCEIRO */}

        <Route
          path="financeiro"
          element={
            <RotaProtegida perfis={PERFIL_FINANCEIRO}>
              <AdminEmConstrucao titulo="Financeiro" />
            </RotaProtegida>
          }
        />

        {/* ROTAS NÃO ENCONTRADAS */}

        <Route
          path="*"
          element={
            <Navigate
              to="/admin"
              replace
            />
          }
        />

      </Route>
    </Routes>
  );
}
