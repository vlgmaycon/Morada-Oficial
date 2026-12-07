
import React from "react";
import { Navigate, Outlet } from "react-router-dom";

import MinhaAreaSidebar from "@/minha area/components/MinhaAreaSidebar";
import MinhaAreaHeader from "@/minha area/components/MinhaAreaHeader";
import useAuth from "@/auth/AuthContext";

import fundoMorada from "@/assets/fundo-morada.png";

/* =========================================================
   LAYOUT DA MINHA ÁREA — SUPER ADMIN
   Fundo compartilhado por todas as páginas do painel.
========================================================= */

export default function MinhaAreaLayout() {
  const { user, isSuperAdmin } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isSuperAdmin || user.ativo !== true) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="relative isolate min-h-screen">

      {/* =====================================================
          FUNDO GLOBAL DO MORADA OFICIAL
      ===================================================== */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          fixed
          inset-0
          z-0
          overflow-hidden
        "
      >
        <img
          src={fundoMorada}
          alt=""
          className="
            absolute
            inset-0
            h-full
            w-full
            scale-[1.04]
            object-cover
            blur-[2px]
          "
        />

        {/* Camada creme translúcida */}

        <div
          className="
            absolute
            inset-0
            bg-[#F8F4EF]/50
          "
        />
      </div>

      {/* =====================================================
          SIDEBAR
      ===================================================== */}

      <MinhaAreaSidebar />

      {/* =====================================================
          CONTEÚDO PRINCIPAL
      ===================================================== */}

      <main
        className="
          relative
          z-10
          min-h-screen
          w-full
          bg-transparent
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
        <div
          className="
            relative
            z-10
            mx-auto
            w-full
            max-w-[1600px]
            space-y-6
          "
        >
          <MinhaAreaHeader />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
