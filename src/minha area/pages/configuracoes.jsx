
import React from "react";

import {
  Settings,
  Construction,
  SlidersHorizontal,
} from "lucide-react";

/* =========================================================
   CONFIGURAÇÕES — SUPER ADMIN
========================================================= */

export default function Configuracoes() {
  return (
    <main className="space-y-6 text-[#343A33]">

      {/* CABEÇALHO */}

      <header className="px-1 pt-1">
        <p className="text-xs font-semibold uppercase tracking-[0.13em] text-[#84917F]">
          Minha Área
        </p>

        <div className="mt-1 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EDF2E9] text-[#71896F]">
            <Settings className="h-6 w-6" strokeWidth={1.8} />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#30382F] sm:text-3xl">
              Configurações
            </h1>

            <p className="mt-1 text-sm text-[#85877E]">
              Gerencie as preferências gerais da plataforma.
            </p>
          </div>
        </div>
      </header>

      {/* CONTEÚDO */}

      <section className="rounded-[25px] border border-[#EAE4DB] bg-white p-6 shadow-[0_8px_28px_rgba(55,55,45,0.045)] sm:p-8">

        <div className="flex flex-col items-center justify-center px-4 py-12 text-center">

          <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#F8F6F1] text-[#71896F]">
            <SlidersHorizontal
              className="h-8 w-8"
              strokeWidth={1.6}
            />
          </div>

          <h2 className="mt-5 text-xl font-semibold text-[#30382F]">
            Configurações gerais
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-[#85877E]">
            As opções de configuração e personalização do
            Morada Oficial serão disponibilizadas nesta área.
          </p>

          <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#F0D9C3] bg-[#FBF0E5] px-4 py-2 text-xs font-semibold text-[#B96F30]">
            <Construction className="h-4 w-4" />
            Em preparação
          </span>

        </div>

      </section>

    </main>
  );
}
