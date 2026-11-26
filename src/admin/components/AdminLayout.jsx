
import React from "react";
import {
  Navigate,
  Outlet,
} from "react-router-dom";

import AdminSidebar from "@/admin/components/AdminSidebar";
import useAuth from "@/auth/AuthContext";

import fundoMorada from "@/assets/fundo-morada-app.png";

const PERFIS_ADMINISTRATIVOS = [
  "admin",
  "sindico",
  "portaria",
  "financeiro",
];

export default function AdminLayout() {
  const { user, carregando } = useAuth();

  /* =======================================================
     AGUARDAR A RESTAURAÇÃO DA SESSÃO
  ======================================================= */

  if (carregando) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F4EF]">
        <p className="text-sm font-medium text-[#595959]">
          Carregando sua sessão...
        </p>
      </div>
    );
  }

  /* =======================================================
     USUÁRIO NÃO AUTENTICADO
  ======================================================= */

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  /* =======================================================
     VALIDAR PERFIL
  ======================================================= */

  if (!PERFIS_ADMINISTRATIVOS.includes(user.role)) {
    if (user.role === "super_admin") {
      return (
        <Navigate
          to="/minha-area"
          replace
        />
      );
    }

    if (user.role === "morador") {
      return (
        <Navigate
          to="/morador"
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

  return (
    <div className="relative min-h-screen overflow-hidden">

      {/* =====================================================
          IMAGEM DE FUNDO — TELA INTEIRA
      ===================================================== */}

      <div
        className="
          fixed
          inset-0
          -z-30
          bg-cover
          bg-center
          bg-no-repeat
        "
        style={{
          backgroundImage: `url(${fundoMorada})`,
        }}
      />

      {/* =====================================================
          OVERLAY ESCURO — IGUAL AO SUPER ADMIN
      ===================================================== */}

      <div
        className="
          fixed
          inset-0
          -z-20
          bg-[linear-gradient(110deg,rgba(6,10,12,0.72)_0%,rgba(10,16,18,0.45)_38%,rgba(14,22,25,0.60)_100%)]
        "
      />

      {/* =====================================================
          BLUR SOBRE TODA A IMAGEM
      ===================================================== */}

      <div
        className="
          fixed
          inset-0
          -z-10
          backdrop-blur-[6px]
        "
      />

      {/* =====================================================
          SIDEBAR ADMIN
      ===================================================== */}

      <AdminSidebar />

      {/* =====================================================
          CONTEÚDO DA APLICAÇÃO
      ===================================================== */}

      <main
        className="
          relative
          min-h-screen
          w-full
          px-4
          py-5
          sm:px-5
          sm:py-6
          lg:pl-[300px]
          lg:pr-8
          lg:py-8
          xl:pr-10
        "
      >
        {/* CAMADA TRANSLÚCIDA ATRÁS DO CONTEÚDO */}

        <div
          className="
            absolute
            inset-0
            rounded-[32px]
            bg-white/[0.02]
            backdrop-blur-[2px]
            pointer-events-none
          "
        />

        {/* CONTEÚDO */}

        <div className="relative z-10 w-full max-w-[1600px]">
          <Outlet />
        </div>

      </main>
    </div>
  );
}
