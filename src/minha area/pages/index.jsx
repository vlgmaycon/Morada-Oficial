
import React, {
  useEffect,
  useState,
} from "react";

import {
  Building2,
  Users,
  ShieldCheck,
  Headset,
  CheckCircle2,
  Clock3,
  CircleAlert,
} from "lucide-react";

import {
  collection,
  getCountFromServer,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/auth/firebase";
import useAuth from "@/auth/AuthContext";

/* ======================================================
   SEÇÕES DO DASHBOARD
====================================================== */

const secoes = [
  {
    id: "condominios",
    titulo: "Condomínios",
    descricao: "Resumo dos condomínios da plataforma.",
    icone: Building2,
  },
  {
    id: "chamados",
    titulo: "Chamados",
    descricao: "Resumo dos chamados registrados.",
    icone: Headset,
  },
  {
    id: "moradores",
    titulo: "Moradores",
    descricao: "Resumo dos moradores cadastrados.",
    icone: Users,
  },
  {
    id: "sindicos",
    titulo: "Síndicos",
    descricao: "Resumo dos síndicos cadastrados.",
    icone: ShieldCheck,
  },
];

/* ======================================================
   DASHBOARD
====================================================== */

export default function MinhaArea() {
  const { user } = useAuth();

  const [selecionado, setSelecionado] =
    useState("condominios");

  const [dados, setDados] = useState({
    condominios: {
      total: 0,
      ativos: 0,
      inativos: 0,
    },

    chamados: {
      total: 0,
      respondidos: 0,
      aguardando: 0,
    },

    moradores: {
      total: 0,
      ativos: 0,
      inativos: 0,
    },

    sindicos: {
      total: 0,
      ativos: 0,
      inativos: 0,
    },
  });

  const [carregando, setCarregando] =
    useState(true);

  /* ======================================================
     CARREGAR DADOS
  ====================================================== */

  async function carregarDashboard() {
    try {
      setCarregando(true);

      /* ================================================
         CONDOMÍNIOS
      ================================================ */

      try {
        const totalSnap =
          await getCountFromServer(
            collection(db, "condominios")
          );

        const ativosSnap =
          await getCountFromServer(
            query(
              collection(db, "condominios"),
              where("ativo", "==", true)
            )
          );

        const total = totalSnap.data().count;
        const ativos = ativosSnap.data().count;

        setDados((atual) => ({
          ...atual,
          condominios: {
            total,
            ativos,
            inativos: total - ativos,
          },
        }));
      } catch (error) {
        console.warn(
          "Não foi possível consultar condomínios:",
          error
        );
      }

      /* ================================================
         MORADORES
      ================================================ */

      try {
        const totalSnap =
          await getCountFromServer(
            query(
              collection(db, "usuarios"),
              where("role", "==", "morador")
            )
          );

        const ativosSnap =
          await getCountFromServer(
            query(
              collection(db, "usuarios"),
              where("role", "==", "morador"),
              where("ativo", "==", true)
            )
          );

        const total = totalSnap.data().count;
        const ativos = ativosSnap.data().count;

        setDados((atual) => ({
          ...atual,
          moradores: {
            total,
            ativos,
            inativos: total - ativos,
          },
        }));
      } catch (error) {
        console.warn(
          "Não foi possível consultar moradores:",
          error
        );
      }

      /* ================================================
         SÍNDICOS
      ================================================ */

      try {
        const totalSnap =
          await getCountFromServer(
            query(
              collection(db, "usuarios"),
              where("role", "==", "sindico")
            )
          );

        const ativosSnap =
          await getCountFromServer(
            query(
              collection(db, "usuarios"),
              where("role", "==", "sindico"),
              where("ativo", "==", true)
            )
          );

        const total = totalSnap.data().count;
        const ativos = ativosSnap.data().count;

        setDados((atual) => ({
          ...atual,
          sindicos: {
            total,
            ativos,
            inativos: total - ativos,
          },
        }));
      } catch (error) {
        console.warn(
          "Não foi possível consultar síndicos:",
          error
        );
      }

      /* ================================================
         CHAMADOS
      ================================================ */

      try {
        const totalSnap =
          await getCountFromServer(
            collection(db, "chamados")
          );

        setDados((atual) => ({
          ...atual,
          chamados: {
            ...atual.chamados,
            total: totalSnap.data().count,
          },
        }));
      } catch (error) {
        console.warn(
          "Não foi possível consultar chamados:",
          error
        );
      }
    } finally {
      setCarregando(false);
    }
  }

  /* ======================================================
     CARREGAMENTO INICIAL
  ====================================================== */

  useEffect(() => {
    carregarDashboard();
  }, []);

  /* ======================================================
     SEÇÃO ATUAL
  ====================================================== */

  const secaoAtual =
    secoes.find(
      (item) => item.id === selecionado
    ) || secoes[0];

  const IconeSecao = secaoAtual.icone;

  /* ======================================================
     USUÁRIO
  ====================================================== */

  const nomeUsuario =
    user?.nome ||
    user?.name ||
    "Usuário";

  const primeiroNome =
    nomeUsuario.trim().split(/\s+/)[0];

  /* ======================================================
     DADOS DA SEÇÃO ATUAL
  ====================================================== */

  const dadosSecao = dados[selecionado];

  /* ======================================================
     RENDER
  ====================================================== */

  return (
    <div className="space-y-7 text-[#343A33]">

      {/* ==================================================
          CABEÇALHO
      ================================================== */}

      <header className="px-1 pt-1">

        <p className="text-xs font-semibold uppercase tracking-[0.13em] text-[#84917F]">
          Minha Área
        </p>

        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#30382F] sm:text-3xl">
          Olá, {primeiroNome}!
        </h1>

        <p className="mt-2 text-sm leading-6 text-[#85877E]">
          Bem-vindo de volta. Aqui está o resumo da
          plataforma Morada Oficial.
        </p>

      </header>

      {/* ==================================================
          BARRA DE SELEÇÃO
      ================================================== */}

      <section className="rounded-2xl border border-[#E8E1D7] bg-white p-1.5 shadow-[0_5px_20px_rgba(55,55,45,0.04)]">

        <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">

          {secoes.map((secao) => {
            const Icone = secao.icone;

            const ativo =
              selecionado === secao.id;

            const quantidade =
              dados[secao.id]?.total ?? 0;

            return (
              <button
                key={secao.id}
                type="button"
                onClick={() =>
                  setSelecionado(secao.id)
                }
                aria-pressed={ativo}
                className={`
                  flex
                  min-h-[50px]
                  min-w-0
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  px-2
                  py-2.5
                  text-center
                  text-[12px]
                  font-semibold
                  transition-colors
                  duration-200
                  sm:px-3
                  sm:text-[14px]
                  ${
                    ativo
                      ? "bg-[#71896F] text-white shadow-[0_5px_14px_rgba(89,119,88,0.13)]"
                      : "bg-transparent text-[#535E50] hover:bg-[#EEF1E9]"
                  }
                `}
              >
                <Icone
                  className={`
                    h-[18px]
                    w-[18px]
                    shrink-0
                    ${ativo ? "text-white" : "text-[#71896F]"}
                  `}
                  strokeWidth={1.8}
                />

                <span>
                  {secao.titulo}
                </span>

                <span className="shrink-0 tabular-nums">
                  {carregando ? "—" : quantidade}
                </span>
              </button>
            );
          })}

        </div>
      </section>

      {/* ==================================================
          RESUMO SELECIONADO
      ================================================== */}

      <section className="rounded-[25px] border border-[#EAE4DB] bg-white p-5 shadow-[0_8px_28px_rgba(55,55,45,0.045)] sm:p-6">

        {/* CABEÇALHO DO RESUMO */}

        <div className="flex items-start gap-4">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EDF2E9] text-[#71896F]">
            <IconeSecao
              className="h-6 w-6"
              strokeWidth={1.8}
            />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#30382F]">
              {secaoAtual.titulo}
            </h2>

            <p className="mt-1 text-sm text-[#85877E]">
              {secaoAtual.descricao}
            </p>
          </div>

        </div>

        {/* CARDS DOS INDICADORES */}

        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">

          <ResumoItem
            icone={<IconeSecao className="h-6 w-6" />}
            titulo="Total"
            valor={
              carregando
                ? "--"
                : dadosSecao?.total ?? 0
            }
            cor="verde"
          />

          <ResumoItem
            icone={<CheckCircle2 className="h-6 w-6" />}
            titulo={
              selecionado === "chamados"
                ? "Respondidos"
                : "Ativos"
            }
            valor={
              carregando
                ? "--"
                : selecionado === "chamados"
                  ? dadosSecao?.respondidos ?? 0
                  : dadosSecao?.ativos ?? 0
            }
            cor="verde"
          />

          <ResumoItem
            icone={
              selecionado === "chamados" ? (
                <Clock3 className="h-6 w-6" />
              ) : (
                <CircleAlert className="h-6 w-6" />
              )
            }
            titulo={
              selecionado === "chamados"
                ? "Aguardando resposta"
                : "Inativos"
            }
            valor={
              carregando
                ? "--"
                : selecionado === "chamados"
                  ? dadosSecao?.aguardando ?? 0
                  : dadosSecao?.inativos ?? 0
            }
            cor="laranja"
          />

        </div>
      </section>

      {/* ==================================================
          ATIVIDADE RECENTE
      ================================================== */}

      <section className="rounded-[25px] border border-[#EAE4DB] bg-white p-5 shadow-[0_8px_28px_rgba(55,55,45,0.045)] sm:p-6">

        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBF0E5] text-[#D9823B]">
            <Clock3 className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#30382F]">
              Atividade recente
            </h2>

            <p className="mt-1 text-sm text-[#85877E]">
              Ações recentes realizadas na plataforma.
            </p>
          </div>

        </div>

        <div className="mt-6 flex min-h-[110px] flex-col items-center justify-center rounded-2xl bg-[#F8F6F1] px-4 py-6 text-center">

          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#9A9B90]">
            <Clock3 className="h-5 w-5" />
          </div>

          <p className="mt-3 text-sm font-medium text-[#62695E]">
            Nenhuma atividade registrada ainda.
          </p>

          <p className="mt-1 text-xs text-[#92938A]">
            As atividades aparecerão aqui quando forem registradas.
          </p>

        </div>

      </section>

    </div>
  );
}

/* ======================================================
   CARD INDIVIDUAL DOS INDICADORES
====================================================== */

function ResumoItem({
  icone,
  titulo,
  valor,
  cor = "verde",
}) {
  const estilo =
    cor === "laranja"
      ? {
          fundo: "bg-[#FBF0E5]",
          icone: "text-[#D9823B]",
          borda: "border-l-[#E98536]",
        }
      : {
          fundo: "bg-[#EDF2E9]",
          icone: "text-[#71896F]",
          borda: "border-l-[#71896F]",
        };

  return (
    <div
      className={`
        flex
        min-h-[112px]
        items-center
        gap-4
        rounded-2xl
        border
        border-[#EAE4DB]
        border-l-[3px]
        ${estilo.borda}
        bg-[#FFFEFC]
        px-5
        py-5
        shadow-[0_5px_18px_rgba(55,55,45,0.035)]
        transition-shadow
        duration-200
        hover:shadow-[0_9px_24px_rgba(55,55,45,0.07)]
      `}
    >
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${estilo.fundo} ${estilo.icone}`}>
        {icone}
      </div>

      <div className="min-w-0">

        <span className="block text-sm font-medium text-[#73796F]">
          {titulo}
        </span>

        <strong className="mt-2 block text-3xl font-bold leading-none tracking-tight text-[#30382F] tabular-nums">
          {valor}
        </strong>

      </div>
    </div>
  );
}
