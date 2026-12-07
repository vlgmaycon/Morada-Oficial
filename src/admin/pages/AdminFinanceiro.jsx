
import React from "react";
import { Construction } from "lucide-react";

export default function AdminFinanceiro() {
  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl rounded-[28px] border border-[#E8E1D7] bg-white p-8 text-center shadow-[0_10px_35px_rgba(66,65,48,0.06)] sm:p-12">

        {/* ÍCONE */}
        <div className="mx-auto mb-7 flex h-24 w-24 items-center justify-center rounded-full bg-[#EEF0E8]">
          <Construction
            className="h-12 w-12 text-[#71896F]"
            strokeWidth={1.5}
          />
        </div>

        {/* TÍTULO */}
        <h1 className="text-3xl font-semibold text-[#505B50]">
          Financeiro
        </h1>

        <p className="mt-3 text-xl font-semibold text-[#71896F]">
          Em criação!
        </p>

        {/* DESCRIÇÃO */}
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#777D75]">
          Estamos preparando este espaço para facilitar
          a gestão dos boletos e das informações financeiras
          do condomínio.
        </p>

        {/* STATUS */}
        <div className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#F8F4EF] px-4 py-2 text-xs font-medium text-[#8A7656]">
          <span className="h-2 w-2 rounded-full bg-[#C5A46D]" />
          Módulo em desenvolvimento
        </div>

      </div>
    </div>
  );
}
