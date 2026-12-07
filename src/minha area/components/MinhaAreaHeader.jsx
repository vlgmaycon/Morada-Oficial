import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  Search,
  Bell,
  ChevronDown,
  ArrowRight,
  Building2,
  Home,
  UserRound,
  UsersRound,
  Headset,
  Settings,
  X,
  LogOut,
  Mail,
  ShieldCheck,
} from "lucide-react";

import useAuth from "@/auth/AuthContext";

const PAGINAS = [
  {
    titulo: "Início",
    descricao: "Visão geral da plataforma",
    to: "/minha-area",
    icon: Home,
  },
  {
    titulo: "Condomínios",
    descricao: "Cadastrar e gerenciar condomínios",
    to: "/minha-area/condominios",
    icon: Building2,
  },
  {
    titulo: "Admin",
    descricao: "Gerenciar acessos administrativos",
    to: "/minha-area/admin",
    icon: UserRound,
  },
  {
    titulo: "Morador",
    descricao: "Consultar moradores cadastrados",
    to: "/minha-area/morador",
    icon: UsersRound,
  },
  {
    titulo: "Chamados",
    descricao: "Acompanhar solicitações e atendimentos",
    to: "/minha-area/chamados",
    icon: Headset,
  },
  {
    titulo: "Configurações",
    descricao: "Configurações da plataforma",
    to: "/minha-area/configuracoes",
    icon: Settings,
  },
];

function normalizarTexto(valor = "") {
  return String(valor)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function MinhaAreaHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [busca, setBusca] = useState("");
  const [mostrarResultados, setMostrarResultados] = useState(false);
  const [notificacoesAbertas, setNotificacoesAbertas] = useState(false);
  const [perfilAberto, setPerfilAberto] = useState(false);

  const buscaRef = useRef(null);
  const notificacoesRef = useRef(null);
  const perfilRef = useRef(null);

  const nome = user?.nome || user?.name || "Super Admin";
  const primeiroNome = nome.trim().split(/\s+/)[0] || "Super Admin";
  const email = user?.email || "";
  const caminhoAtual = location.pathname.replace(/\/+$/, "") || "/";
  const usaCabecalhoDoDashboard = ["/minha-area", "/minha-area/dashboard"].includes(caminhoAtual);
  const foto = user?.foto || "";
  const iniciais = nome
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();

  const resultados = useMemo(() => {
    const termo = normalizarTexto(busca);
    if (!termo) return [];

    return PAGINAS.filter((pagina) =>
      normalizarTexto(`${pagina.titulo} ${pagina.descricao}`).includes(termo)
    );
  }, [busca]);

  useEffect(() => {
    setBusca("");
    setMostrarResultados(false);
    setNotificacoesAbertas(false);
    setPerfilAberto(false);
  }, [location.pathname]);

  useEffect(() => {
    function fecharMenus(event) {
      const alvo = event.target;

      if (!buscaRef.current?.contains(alvo)) {
        setMostrarResultados(false);
      }

      if (!notificacoesRef.current?.contains(alvo)) {
        setNotificacoesAbertas(false);
      }

      if (!perfilRef.current?.contains(alvo)) {
        setPerfilAberto(false);
      }
    }

    document.addEventListener("mousedown", fecharMenus);
    return () => document.removeEventListener("mousedown", fecharMenus);
  }, []);

  function abrirPagina(caminho) {
    setBusca("");
    setMostrarResultados(false);
    navigate(caminho);
  }

  async function sair() {
    setPerfilAberto(false);
    await logout();
    navigate("/login", { replace: true });
  }

  if (usaCabecalhoDoDashboard) return null;

  return (
    <header className="relative z-30 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      {/* PESQUISA GLOBAL */}
      <div ref={buscaRef} className="relative w-full max-w-[520px]">
        <div className="flex h-[48px] w-full items-center gap-3 rounded-full border border-[#E8E1D7] bg-white/90 px-4 shadow-[0_4px_16px_rgba(55,55,45,0.035)] transition focus-within:border-[#A6B49E] focus-within:shadow-[0_0_0_4px_rgba(113,137,111,0.10)]">
          <Search className="h-5 w-5 shrink-0 text-[#687568]" strokeWidth={1.8} />
          <input
            type="search"
            value={busca}
            onChange={(event) => {
              setBusca(event.target.value);
              setMostrarResultados(true);
            }}
            onFocus={() => setMostrarResultados(true)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && resultados[0]) {
                event.preventDefault();
                abrirPagina(resultados[0].to);
              }
              if (event.key === "Escape") setMostrarResultados(false);
            }}
            placeholder="Buscar no sistema..."
            aria-label="Buscar páginas da Minha Área"
            className="h-full min-w-0 flex-1 bg-transparent text-sm text-[#41483F] outline-none placeholder:text-[#999B91]"
          />
          {busca && (
            <button
              type="button"
              onClick={() => {
                setBusca("");
                setMostrarResultados(false);
              }}
              aria-label="Limpar pesquisa"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#8A9287] transition hover:bg-[#F0EEE8] hover:text-[#505B50]"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {mostrarResultados && busca.trim() && (
          <div className="absolute left-0 right-0 top-[56px] z-50 overflow-hidden rounded-2xl border border-[#E8E1D7] bg-white p-2 shadow-[0_16px_40px_rgba(50,55,45,0.14)]">
            {resultados.length ? (
              <div className="space-y-1">
                {resultados.map((pagina) => {
                  const Icone = pagina.icon;
                  return (
                    <button
                      key={pagina.to}
                      type="button"
                      onClick={() => abrirPagina(pagina.to)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-[#F5F4EF]"
                    >
                      <Icone size={21} className="shrink-0 text-[#71896F]" strokeWidth={1.8} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-[#41483F]">{pagina.titulo}</span>
                        <span className="mt-0.5 block text-xs text-[#85877E]">{pagina.descricao}</span>
                      </span>
                      <ArrowRight size={16} className="shrink-0 text-[#71896F]" />
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="px-3 py-4 text-center text-sm text-[#85877E]">
                Nenhuma página encontrada.
              </p>
            )}
          </div>
        )}
      </div>

      {/* NOTIFICAÇÕES E PERFIL */}
      <div className="flex items-center justify-between gap-3 md:justify-end">
        <div ref={notificacoesRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificacoesAbertas((atual) => !atual);
              setPerfilAberto(false);
            }}
            aria-label="Abrir notificações"
            aria-expanded={notificacoesAbertas}
            className="relative flex h-11 w-11 items-center justify-center rounded-full text-[#596657] transition hover:bg-white hover:shadow-sm"
          >
            <Bell size={22} strokeWidth={1.8} />
          </button>

          {notificacoesAbertas && (
            <div className="absolute right-0 top-[52px] z-50 w-[min(350px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-[#E8E1D7] bg-white shadow-[0_16px_45px_rgba(50,55,45,0.14)]">
              <div className="flex items-center justify-between border-b border-[#F0ECE6] px-4 py-4">
                <div>
                  <p className="text-sm font-semibold text-[#30382F]">Notificações</p>
                  <p className="mt-0.5 text-xs text-[#85877E]">Central do Super Admin</p>
                </div>
                <Bell size={19} className="text-[#71896F]" />
              </div>
              <div className="flex flex-col items-center px-5 py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2E9] text-[#71896F]">
                  <Bell size={23} strokeWidth={1.7} />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#485146]">Central de notificações</p>
                <p className="mt-1 max-w-[260px] text-xs leading-5 text-[#85877E]">
                  A conexão com os eventos do sistema será ativada na etapa de integração das notificações.
                </p>
              </div>
            </div>
          )}
        </div>

        <div ref={perfilRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setPerfilAberto((atual) => !atual);
              setNotificacoesAbertas(false);
            }}
            aria-expanded={perfilAberto}
            aria-label="Abrir menu do perfil"
            className="flex min-w-0 items-center gap-3 rounded-full px-1.5 py-1 transition hover:bg-white/80"
          >
            {foto ? (
              <img
                src={foto}
                alt="Foto do perfil"
                className="h-10 w-10 shrink-0 rounded-full border border-[#DCE5D8] object-cover"
              />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#71896F] text-xs font-semibold text-white">
                {iniciais || "SA"}
              </span>
            )}
            <span className="hidden min-w-0 text-left sm:block">
              <span className="block max-w-[155px] truncate text-sm font-semibold text-[#30382F]">
                Olá, {primeiroNome}!
              </span>
              <span className="mt-0.5 block text-[11px] text-[#85877E]">Super Admin</span>
            </span>
            <ChevronDown size={16} className={`shrink-0 text-[#85877E] transition-transform ${perfilAberto ? "rotate-180" : ""}`} />
          </button>

          {perfilAberto && (
            <div className="absolute right-0 top-[54px] z-50 w-[min(310px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-[#E8E1D7] bg-white shadow-[0_16px_45px_rgba(50,55,45,0.14)]">
              <div className="border-b border-[#F0ECE6] bg-[#FBF9F5] p-4">
                <div className="flex items-center gap-3">
                  {foto ? (
                    <img src={foto} alt="" className="h-11 w-11 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#71896F] text-xs font-semibold text-white">{iniciais || "SA"}</span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#30382F]">{nome}</p>
                    <p className="mt-0.5 truncate text-xs text-[#85877E]">Super Admin</p>
                  </div>
                </div>
                {email && (
                  <p className="mt-3 flex items-center gap-2 break-all text-xs text-[#73796F]">
                    <Mail size={14} className="shrink-0 text-[#84917F]" />
                    {email}
                  </p>
                )}
              </div>

              <div className="p-2">
                <div className="flex items-center gap-3 rounded-xl px-3 py-3">
                  <ShieldCheck size={18} className="shrink-0 text-[#71896F]" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#485146]">Conta do Super Admin</p>
                    <p className="mt-0.5 text-[11px] text-[#85877E]">Acesso global à plataforma</p>
                  </div>
                </div>
                <Link
                  to="/minha-area/configuracoes"
                  onClick={() => setPerfilAberto(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#505B50] transition hover:bg-[#EEF1E9] hover:text-[#526D53]"
                >
                  <Settings size={18} className="text-[#71896F]" />
                  Configurações
                </Link>
                <button
                  type="button"
                  onClick={sair}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-[#9A6542] transition hover:bg-[#FBF0E5]"
                >
                  <LogOut size={18} />
                  Sair da plataforma
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
