import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Search,
  Bell,
  ChevronDown,
  Building2,
  UsersRound,
  ShieldCheck,
  Headset,
  Settings,
  ArrowRight,
  LayoutDashboard,
  UserRound,
  X,
} from "lucide-react";

import { db } from "@/auth/firebase";
import useAuth from "@/auth/AuthContext";

import bannerCondominio from "@/assets/banner-condominio-morada.png";

import {
  collection,
  getCountFromServer,
  query,
  where,
} from "firebase/firestore";

/* =========================================================
   DASHBOARD — SUPER ADMIN
========================================================= */

const atalhos = [
  {
    titulo: "Condomínios",
    descricao: "Gerenciar condomínios",
    acao: "Acessar",
    to: "/minha-area/condominios",
    icon: Building2,
  },
  {
    titulo: "Administradores",
    descricao: "Gerenciar acessos",
    acao: "Gerenciar",
    to: "/minha-area/admin",
    icon: ShieldCheck,
  },
  {
    titulo: "Moradores",
    descricao: "Consultar moradores",
    acao: "Acessar",
    to: "/minha-area/morador",
    icon: UsersRound,
  },
  {
    titulo: "Chamados",
    descricao: "Acompanhar solicitações",
    acao: "Acessar",
    to: "/minha-area/chamados",
    icon: Headset,
  },
  {
    titulo: "Configurações",
    descricao: "Configurar a plataforma",
    acao: "Acessar",
    to: "/minha-area/configuracoes",
    icon: Settings,
  },
];

export default function Dashboard() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");

  const [totais, setTotais] = useState({
    condominios: 0,
    moradores: 0,
    sindicos: 0,
    chamados: 0,
  });

  /* =======================================================
     CARREGAR RESUMO DA PLATAFORMA
     Mantém as consultas existentes ao Firestore.
  ======================================================= */

  async function carregarResumo() {
    const resultado = {
      condominios: 0,
      moradores: 0,
      sindicos: 0,
      chamados: 0,
    };

    try {
      /* CONDOMÍNIOS */

      try {
        const snap = await getCountFromServer(
          collection(db, "condominios")
        );

        resultado.condominios = snap.data().count;
      } catch (error) {
        console.warn(
          "Não foi possível consultar condomínios:",
          error
        );
      }

      /* MORADORES */

      try {
        const snap = await getCountFromServer(
          query(
            collection(db, "usuarios"),
            where("role", "==", "morador")
          )
        );

        resultado.moradores = snap.data().count;
      } catch (error) {
        console.warn(
          "Não foi possível consultar moradores:",
          error
        );
      }

      /* SÍNDICOS */

      try {
        const snap = await getCountFromServer(
          query(
            collection(db, "usuarios"),
            where("role", "==", "sindico")
          )
        );

        resultado.sindicos = snap.data().count;
      } catch (error) {
        console.warn(
          "Não foi possível consultar síndicos:",
          error
        );
      }

      /* CHAMADOS */

      try {
        const snap = await getCountFromServer(
          collection(db, "chamados")
        );

        resultado.chamados = snap.data().count;
      } catch (error) {
        console.warn(
          "Não foi possível consultar chamados:",
          error
        );
      }

      setTotais(resultado);
    } catch (error) {
      console.error(
        "Erro ao carregar dashboard:",
        error
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarResumo();
  }, []);

  /* =======================================================
     DADOS DO USUÁRIO
  ======================================================= */

  const nomeUsuario =
    user?.nome ||
    user?.name ||
    "Usuário";

  const primeiroNome = nomeUsuario
    .trim()
    .split(/\s+/)[0];

  const iniciais = nomeUsuario
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();

  /* =======================================================
     PESQUISA DE MÓDULOS
  ======================================================= */

  function normalizarTexto(texto) {
    return texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  const resultadosPesquisa = atalhos.filter((item) => {
    const termo = normalizarTexto(busca.trim());

    if (!termo) return false;

    return normalizarTexto(
      `${item.titulo} ${item.descricao}`
    ).includes(termo);
  });

  /* =======================================================
     DADOS RESUMIDOS
  ======================================================= */

  const linhasResumo = [
    {
      titulo: "Condomínios cadastrados",
      descricao: "Empreendimentos na plataforma",
      valor: totais.condominios,
      icon: Building2,
      to: "/minha-area/condominios",
      cor: "verde",
    },
    {
      titulo: "Moradores cadastrados",
      descricao: "Contas de moradores",
      valor: totais.moradores,
      icon: UsersRound,
      to: "/minha-area/morador",
      cor: "verde",
    },
    {
      titulo: "Síndicos cadastrados",
      descricao: "Acessos de síndicos",
      valor: totais.sindicos,
      icon: ShieldCheck,
      to: "/minha-area/admin",
      cor: "laranja",
    },
  ];

  /* =======================================================
     RENDERIZAÇÃO
  ======================================================= */

  return (
    <div className="space-y-5 text-[#343A33]">

      {/* =====================================================
          CABEÇALHO SUPERIOR
      ===================================================== */}

      <header
        className="
          relative
          flex
          flex-col
          gap-4
          md:flex-row
          md:items-center
          md:justify-between
        "
      >

        {/* PESQUISA */}

        <div className="relative w-full max-w-[465px]">
          <div
            className="
              flex
              h-[45px]
              w-full
              items-center
              gap-3
              rounded-full
              border
              border-[#E8E1D7]
              bg-white/85
              px-4
              shadow-[0_3px_12px_rgba(50,55,45,0.035)]
              transition
              focus-within:border-[#A6B49E]
              focus-within:shadow-[0_0_0_3px_rgba(113,137,111,0.10)]
            "
          >
            <Search
              className="h-5 w-5 shrink-0 text-[#687568]"
              strokeWidth={1.8}
            />

            <input
              type="search"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              placeholder="Buscar no sistema..."
              aria-label="Buscar módulos do sistema"
              className="
                h-full
                min-w-0
                flex-1
                bg-transparent
                text-sm
                text-[#41483F]
                outline-none
                placeholder:text-[#999B91]
              "
            />

            {busca && (
              <button
                type="button"
                onClick={() => setBusca("")}
                aria-label="Limpar pesquisa"
                className="
                  flex
                  h-7
                  w-7
                  items-center
                  justify-center
                  rounded-full
                  text-[#8A9287]
                  transition
                  hover:bg-[#F0EEE8]
                  hover:text-[#505B50]
                "
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* RESULTADOS DA PESQUISA */}

          {busca.trim() && (
            <div
              className="
                absolute
                left-0
                right-0
                top-[52px]
                z-30
                overflow-hidden
                rounded-2xl
                border
                border-[#E8E1D7]
                bg-white
                p-2
                shadow-[0_12px_35px_rgba(50,55,45,0.12)]
              "
            >
              {resultadosPesquisa.length > 0 ? (
                <div className="space-y-1">
                  {resultadosPesquisa.map((item) => {
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setBusca("")}
                        className="
                          flex
                          items-center
                          gap-3
                          rounded-xl
                          px-3
                          py-3
                          transition
                          hover:bg-[#F5F4EF]
                        "
                      >
                        <Icon
                          size={21}
                          className="shrink-0 text-[#71896F]"
                          strokeWidth={1.8}
                        />

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#41483F]">
                            {item.titulo}
                          </p>

                          <p className="mt-0.5 text-xs text-[#85877E]">
                            {item.descricao}
                          </p>
                        </div>

                        <ArrowRight
                          size={17}
                          className="shrink-0 text-[#71896F]"
                        />
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <p className="px-3 py-4 text-center text-sm text-[#85877E]">
                  Nenhum módulo encontrado.
                </p>
              )}
            </div>
          )}
        </div>

        {/* NOTIFICAÇÕES E PERFIL */}

        <div className="flex items-center justify-between gap-3 md:justify-end">

          <div
            aria-label="Área de notificações"
            title="Notificações"
            className="
              relative
              flex
              h-10
              w-10
              shrink-0
              items-center
              justify-center
              rounded-full
              text-[#596657]
              transition
              hover:bg-white
            "
          >
            <Bell
              size={22}
              strokeWidth={1.8}
            />
          </div>

          <div
            className="
              flex
              min-w-0
              items-center
              gap-3
              rounded-full
              px-1.5
              py-1
            "
          >
            <div
              className="
                flex
                h-10
                w-10
                shrink-0
                items-center
                justify-center
                rounded-full
                bg-[#71896F]
                text-xs
                font-semibold
                text-white
              "
            >
              {iniciais || "SA"}
            </div>

            <div className="min-w-0">
              <p className="max-w-[160px] truncate text-sm font-semibold text-[#30382F]">
                Olá, {primeiroNome}!
              </p>
            </div>

            <ChevronDown
              size={16}
              className="shrink-0 text-[#85877E]"
            />
          </div>
        </div>
      </header>

      {/* =====================================================
          BANNER PRINCIPAL COM FOTO DO CONDOMÍNIO
      ===================================================== */}

      <section
        className="
          relative
          isolate
          min-h-[220px]
          overflow-hidden
          rounded-[20px]
          border
          border-[#E8E0D5]
          shadow-[0_8px_25px_rgba(65,65,48,0.07)]
          sm:min-h-[230px]
          lg:min-h-[245px]
        "
      >
        {/* FOTO: CONDOMÍNIO MENOR À ESQUERDA E MAIOR À DIREITA */}

        <img
          src={bannerCondominio}
          alt="Vista de um condomínio residencial moderno"
          className="
            absolute
            inset-0
            h-full
            w-full
            object-cover
          "
          style={{
            objectPosition: "center 48%",
          }}
        />

        {/* DEGRADÊ PARA LEGIBILIDADE DO TEXTO */}

        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(
                90deg,
                rgba(250,247,240,0.98) 0%,
                rgba(250,247,240,0.94) 22%,
                rgba(250,247,240,0.78) 38%,
                rgba(250,247,240,0.20) 61%,
                rgba(250,247,240,0.00) 78%
              )
            `,
          }}
        />

        {/* ACENTO VERDE E LARANJA SUPERIOR */}

        <div
          className="
            absolute
            left-0
            top-0
            h-[7px]
            w-[230px]
            rounded-br-full
            bg-gradient-to-r
            from-[#526D53]
            via-[#71896F]
            to-[#E98536]
          "
        />

        {/* ACENTO INFERIOR */}

        <div
          className="
            absolute
            bottom-0
            right-0
            h-[7px]
            w-[250px]
            rounded-tl-full
            bg-gradient-to-l
            from-[#71896F]
            via-[#E98536]
            to-transparent
          "
        />

        <div
          className="
            relative
            z-10
            flex
            min-h-[220px]
            items-center
            px-6
            py-7
            sm:min-h-[230px]
            sm:px-8
            lg:min-h-[245px]
            lg:px-10
          "
        >
          <div className="max-w-[470px]">

            <h1
              className="
                text-[27px]
                font-bold
                leading-tight
                tracking-tight
                text-[#30382F]
                sm:text-[32px]
                lg:text-[36px]
              "
            >
              Bem-vindo, {primeiroNome}!
            </h1>

            <p
              className="
                mt-2
                max-w-[390px]
                text-sm
                leading-6
                text-[#4F594D]
                sm:text-base
              "
            >
              A gestão da plataforma Morada Oficial
              mais simples e organizada.
            </p>

            <div className="mt-4 h-[3px] w-[84px] rounded-full bg-[#E98536]" />

          </div>
        </div>
      </section>

      {/* =====================================================
          ATALHOS PRINCIPAIS
      ===================================================== */}

      <section aria-label="Acessos rápidos">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">

          {atalhos.map((item) => (
            <AtalhoCard
              key={item.to}
              item={item}
            />
          ))}

        </div>
      </section>

      {/* =====================================================
          RESUMO — COMPOSIÇÃO DE TRÊS PAINÉIS
      ===================================================== */}

      <section
        className="
          grid
          grid-cols-1
          gap-4
          xl:grid-cols-[1.35fr_0.95fr_0.82fr]
        "
        aria-label="Resumo da plataforma"
      >

        {/* PAINEL ESQUERDO — INDICADORES */}

        <div
          className="
            min-w-0
            rounded-[20px]
            border
            border-[#EAE4DB]
            bg-white
            p-5
            shadow-[0_6px_20px_rgba(55,55,45,0.045)]
            sm:p-6
          "
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <LayoutDashboard
                size={23}
                className="shrink-0 text-[#71896F]"
                strokeWidth={1.8}
              />

              <h2 className="truncate text-base font-bold text-[#30382F] sm:text-lg">
                Visão geral da plataforma
              </h2>
            </div>

            <Link
              to="/minha-area/condominios"
              className="
                shrink-0
                text-xs
                font-semibold
                text-[#657A61]
                transition
                hover:text-[#E98536]
              "
            >
              Ver todos
              <ArrowRight
                size={14}
                className="ml-1 inline-block"
              />
            </Link>
          </div>

          <div className="divide-y divide-[#F0ECE6]">
            {linhasResumo.map((item) => (
              <ResumoLinha
                key={item.titulo}
                item={item}
                loading={loading}
              />
            ))}
          </div>
        </div>

        {/* PAINEL CENTRAL — CHAMADOS */}

        <div
          className="
            relative
            flex
            min-w-0
            flex-col
            overflow-hidden
            rounded-[20px]
            border
            border-[#EAE4DB]
            bg-white
            p-5
            shadow-[0_6px_20px_rgba(55,55,45,0.045)]
            sm:p-6
          "
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Headset
                size={23}
                className="shrink-0 text-[#71896F]"
                strokeWidth={1.8}
              />

              <h2 className="text-base font-bold text-[#30382F] sm:text-lg">
                Chamados
              </h2>
            </div>

            <Link
              to="/minha-area/chamados"
              className="
                shrink-0
                text-xs
                font-semibold
                text-[#657A61]
                transition
                hover:text-[#E98536]
              "
            >
              Ver todos
              <ArrowRight
                size={14}
                className="ml-1 inline-block"
              />
            </Link>
          </div>

          <div className="mt-5 flex flex-1 flex-col justify-center rounded-2xl bg-[#F8F7F2] px-5 py-5">
            <p className="text-xs font-medium text-[#7C8277]">
              Total de chamados registrados
            </p>

            <p className="mt-2 text-[42px] font-bold leading-none tracking-tight text-[#30382F] tabular-nums">
              {loading
                ? "—"
                : totais.chamados.toLocaleString("pt-BR")}
            </p>

            <p className="mt-2 text-xs leading-5 text-[#85877E]">
              Solicitações registradas em toda a plataforma.
            </p>

            <div className="mt-4 h-[3px] w-full overflow-hidden rounded-full bg-[#E9E8DF]">
              <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-[#71896F] to-[#E98536]" />
            </div>
          </div>

          <Link
            to="/minha-area/chamados"
            className="
              mt-4
              inline-flex
              min-h-[42px]
              items-center
              justify-center
              gap-2
              rounded-xl
              border
              border-[#E5E7DE]
              bg-white
              px-4
              py-2.5
              text-sm
              font-semibold
              text-[#526D53]
              transition
              hover:bg-[#F3F5EF]
            "
          >
            Acompanhar chamados
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* PAINEL DIREITO — IDENTIDADE DA PLATAFORMA */}

        <div
          className="
            min-w-0
            overflow-hidden
            rounded-[20px]
            border
            border-[#EAE4DB]
            bg-white
            shadow-[0_6px_20px_rgba(55,55,45,0.045)]
          "
        >
          <div className="relative h-[112px] overflow-hidden">
            <img
              src={bannerCondominio}
              alt=""
              className="h-full w-full object-cover"
              style={{
                objectPosition: "right center",
              }}
            />

            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  "linear-gradient(90deg, rgba(45,65,44,0.24), rgba(45,65,44,0.04))",
              }}
            />
          </div>

          <div className="p-5">
            <p className="text-xs text-[#85877E]">
              Plataforma
            </p>

            <h2 className="mt-0.5 text-lg font-bold text-[#30382F]">
              Morada Oficial
            </h2>

            <p className="mt-1 text-xs leading-5 text-[#85877E]">
              Gestão inteligente de condomínios.
            </p>

            <div className="mt-4 rounded-xl bg-[#EEF2E9] px-3 py-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck
                  size={21}
                  className="shrink-0 text-[#647D61]"
                  strokeWidth={1.8}
                />

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#526D53]">
                    Painel do Super Admin
                  </p>

                  <p className="mt-0.5 text-[10px] leading-4 text-[#75836F]">
                    Visão geral de toda a plataforma.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* =====================================================
          BANNER VERDE DE SEGURANÇA
      ===================================================== */}

      <section
        className="
          relative
          isolate
          overflow-hidden
          rounded-[18px]
          bg-gradient-to-r
          from-[#526D53]
          via-[#71896F]
          to-[#81947A]
          px-5
          py-5
          text-white
          shadow-[0_7px_22px_rgba(70,95,68,0.15)]
          sm:px-7
          lg:px-9
        "
      >
        <Building2
          className="
            pointer-events-none
            absolute
            -bottom-8
            right-5
            h-36
            w-36
            text-white/[0.10]
            sm:right-16
            sm:h-44
            sm:w-44
          "
          strokeWidth={0.8}
        />

        <div
          className="
            relative
            z-10
            flex
            flex-col
            gap-5
            md:flex-row
            md:items-center
            md:justify-between
          "
        >
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center border-r border-white/25 pr-4">
              <ShieldCheck
                size={43}
                strokeWidth={1.5}
              />
            </div>

            <div>
              <h2 className="text-base font-semibold sm:text-lg">
                Sua segurança é nossa prioridade.
              </h2>

              <p className="mt-1 text-xs leading-5 text-white/80 sm:text-sm">
                Acompanhe os registros e mantenha a gestão
                dos condomínios organizada.
              </p>
            </div>
          </div>

          <Link
            to="/minha-area/chamados"
            className="
              inline-flex
              min-h-[43px]
              shrink-0
              items-center
              justify-center
              gap-2
              self-start
              rounded-xl
              bg-[#FBF8F2]
              px-5
              py-3
              text-sm
              font-semibold
              text-[#435B43]
              shadow-sm
              transition
              duration-200
              hover:bg-white
              md:self-auto
            "
          >
            Acessar chamados
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

    </div>
  );
}

/* =========================================================
   CARD DE ATALHO
   ÍCONE DIRETO NO CARD, SEM QUADRADO INTERNO.
========================================================= */

function AtalhoCard({ item }) {
  const Icon = item.icon;

  return (
    <Link
      to={item.to}
      className="
        group
        flex
        min-h-[126px]
        flex-col
        items-center
        justify-center
        rounded-[18px]
        border
        border-[#EAE4DB]
        bg-white
        px-3
        py-4
        text-center
        shadow-[0_5px_16px_rgba(55,55,45,0.035)]
        transition
        duration-200
        hover:-translate-y-0.5
        hover:border-[#D8DFD2]
        hover:shadow-[0_9px_22px_rgba(55,55,45,0.07)]
      "
    >
      <Icon
        className="
          h-[39px]
          w-[39px]
          text-[#657B62]
          transition
          duration-200
          group-hover:scale-105
          group-hover:text-[#526D53]
        "
        strokeWidth={1.65}
      />

      <h3 className="mt-2.5 text-sm font-semibold text-[#333B32]">
        {item.titulo}
      </h3>

      <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#777D73]">
        {item.acao}
        <ArrowRight
          size={12}
          className="transition-transform duration-200 group-hover:translate-x-0.5"
        />
      </p>
    </Link>
  );
}

/* =========================================================
   LINHA DO RESUMO DA PLATAFORMA
========================================================= */

function ResumoLinha({ item, loading }) {
  const Icon = item.icon;

  const corIcone =
    item.cor === "laranja"
      ? "text-[#D9823B]"
      : "text-[#71896F]";

  const fundoIcone =
    item.cor === "laranja"
      ? "bg-[#FBF0E5]"
      : "bg-[#EEF2E9]";

  return (
    <Link
      to={item.to}
      className="
        group
        flex
        items-center
        gap-3
        py-3.5
        transition
        hover:bg-[#FCFBF8]
      "
    >
      <div
        className={`
          flex
          h-10
          w-10
          shrink-0
          items-center
          justify-center
          rounded-full
          ${fundoIcone}
          ${corIcone}
        `}
      >
        <Icon
          size={20}
          strokeWidth={1.8}
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[#3E453B]">
          {item.titulo}
        </p>

        <p className="mt-0.5 truncate text-[11px] text-[#85877E]">
          {item.descricao}
        </p>
      </div>

      <strong className="shrink-0 text-lg font-bold text-[#30382F] tabular-nums">
        {loading
          ? "—"
          : item.valor.toLocaleString("pt-BR")}
      </strong>
    </Link>
  );
}
