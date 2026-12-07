
import React, { useEffect, useState } from "react";

import { collection, getDocs } from "firebase/firestore";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence,
} from "firebase/auth";

import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  UserRound,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

import useAuth from "@/auth/AuthContext";
import { auth, db } from "@/auth/firebase";

import fundoLogin from "@/assets/fundo-morada-login-novo.png";
import logoMorada from "@/assets/logo-morada-login-app.png";

/* =========================================================
   FORMATAÇÃO
========================================================= */

function somenteNumeros(valor = "") {
  return String(valor).replace(/\D/g, "");
}

function formatarCPF(valor = "") {
  const numeros = somenteNumeros(valor).slice(0, 11);

  if (numeros.length <= 3) return numeros;

  if (numeros.length <= 6) {
    return `${numeros.slice(0, 3)}.${numeros.slice(3)}`;
  }

  if (numeros.length <= 9) {
    return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6)}`;
  }

  return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6, 9)}-${numeros.slice(9)}`;
}

function formatarIdentificador(valor = "") {
  if (/[a-zA-Z@]/.test(String(valor))) {
    return valor;
  }

  return formatarCPF(valor);
}

function obterEnderecoCondominio(condominio) {
  if (!condominio) return "";

  if (typeof condominio.endereco === "string") {
    return [
      condominio.endereco,
      condominio.numero ? `nº ${condominio.numero}` : "",
      condominio.bairro,
      condominio.cidade,
      condominio.estado,
      condominio.cep,
    ]
      .filter(Boolean)
      .join(" - ");
  }

  if (
    condominio.endereco &&
    typeof condominio.endereco === "object"
  ) {
    const endereco = condominio.endereco;

    return [
      endereco.rua,
      endereco.numero,
      endereco.bairro,
      endereco.cidade,
      endereco.estado,
      endereco.cep,
    ]
      .filter(Boolean)
      .join(" - ");
  }

  return [
    condominio.rua,
    condominio.numero,
    condominio.bairro,
    condominio.cidade,
    condominio.estado,
    condominio.cep,
  ]
    .filter(Boolean)
    .join(" - ");
}

function obterMensagemErroLogin(error) {
  switch (error?.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "E-mail, CPF ou senha incorretos.";

    case "auth/invalid-email":
      return "O e-mail informado é inválido.";

    case "auth/user-disabled":
      return "Esta conta está desativada.";

    case "auth/too-many-requests":
      return "Muitas tentativas de login. Aguarde alguns minutos e tente novamente.";

    case "auth/network-request-failed":
      return "Não foi possível conectar ao servidor. Verifique sua internet.";

    default:
      return (
        error?.message ||
        "Não foi possível realizar o login. Tente novamente."
      );
  }
}

/* =========================================================
   COMPONENTE
========================================================= */

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identificador, setIdentificador] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [lembrarMe, setLembrarMe] = useState(false);

  const [condominio, setCondominio] = useState("");
  const [condominioSelecionado, setCondominioSelecionado] =
    useState(null);

  const [condominios, setCondominios] = useState([]);
  const [carregandoCondominios, setCarregandoCondominios] =
    useState(true);
  const [erroCondominios, setErroCondominios] = useState("");

  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  /* =======================================================
     MANTER A TELA FIXA
  ======================================================= */

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    const estilosAnteriores = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyWidth: body.style.width,
    };

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.width = "100%";

    return () => {
      html.style.overflow = estilosAnteriores.htmlOverflow;
      body.style.overflow = estilosAnteriores.bodyOverflow;
      body.style.position = estilosAnteriores.bodyPosition;
      body.style.width = estilosAnteriores.bodyWidth;
    };
  }, []);

  /* =======================================================
     CARREGAR CATÁLOGO PÚBLICO
  ======================================================= */

  useEffect(() => {
    let ativo = true;

    async function carregarCondominios() {
      setCarregandoCondominios(true);
      setErroCondominios("");

      try {
        const resultado = await getDocs(
          collection(db, "condominios_publicos")
        );

        if (!ativo) return;

        const lista = resultado.docs.map((documento) => {
          const dados = documento.data();

          return {
            id: documento.id,
            ...dados,
            nome: dados.nome || "Condomínio sem nome",
            endereco: obterEnderecoCondominio(dados),
          };
        });

        lista.sort((a, b) =>
          String(a.nome || "").localeCompare(
            String(b.nome || ""),
            "pt-BR"
          )
        );

        setCondominios(lista);
      } catch (error) {
        console.error(
          "[LOGIN] Erro ao carregar catálogo:",
          error?.code || error?.message
        );

        if (ativo) {
          setErroCondominios(
            "Não foi possível carregar os condomínios. Verifique sua conexão."
          );
        }
      } finally {
        if (ativo) {
          setCarregandoCondominios(false);
        }
      }
    }

    carregarCondominios();

    return () => {
      ativo = false;
    };
  }, []);

  /* =======================================================
     SUGESTÕES DE CONDOMÍNIO
  ======================================================= */

  const termoCondominio = condominio.trim().toLowerCase();

  const sugestoes = condominios.filter((item) => {
    if (!termoCondominio) return false;

    const nome = String(item.nome || "").toLowerCase();
    const endereco = String(item.endereco || "").toLowerCase();

    return (
      nome.includes(termoCondominio) ||
      endereco.includes(termoCondominio)
    );
  });

  /* =======================================================
     REDIRECIONAR POR PERFIL
  ======================================================= */

  function direcionarConta(conta) {
    if (conta?.role === "super_admin") {
      navigate("/minha-area", { replace: true });
      return true;
    }

    if (
      conta?.role === "admin" ||
      conta?.role === "sindico" ||
      conta?.role === "portaria"
    ) {
      navigate("/admin", { replace: true });
      return true;
    }

    if (conta?.role === "morador") {
      navigate("/morador", { replace: true });
      return true;
    }

    return false;
  }

  /* =======================================================
     LOGIN
  ======================================================= */

  async function handleSubmit(evento) {
    evento.preventDefault();

    if (carregando) return;

    setErro("");

    if (!identificador.trim()) {
      setErro("Informe seu CPF ou e-mail.");
      return;
    }

    if (!password) {
      setErro("Informe sua senha.");
      return;
    }

    setCarregando(true);

    try {
      await setPersistence(
        auth,
        lembrarMe
          ? browserLocalPersistence
          : browserSessionPersistence
      );

      const conta = await login(
        identificador,
        password,
        condominioSelecionado
      );

      if (!conta) {
        setErro(
          "Não foi possível validar seu acesso. Confira os dados e tente novamente."
        );
        return;
      }

      const redirecionado = direcionarConta(conta);

      if (!redirecionado) {
        setErro("Seu perfil não possui acesso ao aplicativo.");
      }
    } catch (error) {
      console.error(
        "[LOGIN] Erro:",
        error?.code || error?.message
      );

      setErro(obterMensagemErroLogin(error));
    } finally {
      setCarregando(false);
    }
  }

  /* =========================================================
     RENDERIZAÇÃO
  ========================================================= */

  return (
    <main
      id="morada-login-root"
      className="fixed inset-0 isolate h-[100dvh] w-full overflow-hidden overscroll-none bg-[#F8F0E8] text-[#304438]"
    >
      <img
        id="morada-login-fundo"
        src={fundoLogin}
        alt="Condomínio residencial"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center"
        fetchPriority="high"
      />

      <div
        id="morada-login-conteudo"
        className="absolute inset-0 z-10 flex h-full w-full items-center justify-center overflow-hidden px-4 sm:px-8 lg:justify-end lg:px-14 xl:px-20"
      >
        <div
          id="morada-login-coluna"
          className="w-full max-w-[580px] lg:mr-[2vw]"
        >
          <section
            id="morada-login-card"
            className="w-full rounded-[28px] border border-[#EADFD3] bg-[#F8F0E8]/95 p-6 shadow-[0_20px_60px_rgba(77,62,43,0.16)] backdrop-blur-2xl sm:rounded-[32px] sm:p-9 lg:p-10"
          >
            <div className="mb-5 flex flex-col items-center text-center sm:mb-6">
              <div className="relative mb-5 h-[min(155px,calc((100vw_-_80px)_/_2))] w-full sm:h-[170px] lg:h-[185px]">
                <img
                  src={logoMorada}
                  alt="Morada Oficial"
                  className="absolute left-1/2 top-1/2 h-full w-[calc(100%+16px)] max-w-[520px] -translate-x-1/2 -translate-y-1/2 object-contain"
                />
              </div>

              <h1 className="text-[27px] font-semibold leading-tight tracking-tight text-[#304438] sm:text-[30px]">
                Acesse sua conta
              </h1>
            </div>

            {erro && (
              <div
                role="alert"
                className="mb-4 rounded-2xl border border-[#B96B5D]/20 bg-[#B96B5D]/10 px-4 py-3 text-sm leading-5 text-[#934D43]"
              >
                {erro}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#829286]" />

                  <input
                    id="identificador"
                    type="text"
                    placeholder="CPF ou E-mail"
                    aria-label="CPF ou E-mail"
                    value={identificador}
                    onChange={(evento) => {
                      setIdentificador(
                        formatarIdentificador(evento.target.value)
                      );
                      setErro("");
                    }}
                    className="w-full rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 pl-12 pr-4 text-sm text-[#304438] outline-none transition-all placeholder:text-[#9AA69C] focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:cursor-not-allowed disabled:opacity-60"
                    autoComplete="username"
                    inputMode="text"
                    autoCapitalize="none"
                    autoCorrect="off"
                    required
                    disabled={carregando}
                  />
                </div>
              </div>

              <div>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#829286]" />

                  <input
                    id="password"
                    type={mostrarSenha ? "text" : "password"}
                    placeholder="Senha"
                    aria-label="Senha"
                    value={password}
                    onChange={(evento) => {
                      setPassword(evento.target.value);
                      setErro("");
                    }}
                    className="w-full rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 pl-12 pr-12 text-sm text-[#304438] outline-none transition-all placeholder:text-[#9AA69C] focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:cursor-not-allowed disabled:opacity-60"
                    autoComplete="current-password"
                    required
                    disabled={carregando}
                  />

                  <button
                    type="button"
                    onClick={() => setMostrarSenha((valor) => !valor)}
                    disabled={carregando}
                    className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-xl p-2 text-[#829286] transition-all hover:bg-[#829B83]/10 hover:text-[#405F49] disabled:opacity-50"
                    aria-label={
                      mostrarSenha ? "Ocultar senha" : "Mostrar senha"
                    }
                  >
                    {mostrarSenha ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="relative">
                <label
                  htmlFor="condominio"
                  className="mb-2 block text-sm font-medium text-[#405347]"
                >
                  Condomínio
                </label>

                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#829286]" />

                  <input
                    id="condominio"
                    type="text"
                    placeholder="Digite o nome do condomínio"
                    value={condominio}
                    onChange={(evento) => {
                      setCondominio(evento.target.value);
                      setCondominioSelecionado(null);
                      setErro("");
                    }}
                    className="w-full rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 pl-12 pr-4 text-sm text-[#304438] outline-none transition-all placeholder:text-[#9AA69C] focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={carregando}
                    autoComplete="off"
                  />
                </div>

                {carregandoCondominios && termoCondominio && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-[#829087]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#66816C]" />
                    Carregando condomínios...
                  </div>
                )}

                {erroCondominios && (
                  <p
                    role="alert"
                    className="mt-2 text-xs font-medium text-[#A35D50]"
                  >
                    {erroCondominios}
                  </p>
                )}

                {!condominioSelecionado &&
                  termoCondominio.length > 0 &&
                  !carregandoCondominios && (
                    <div className="absolute left-0 right-0 z-30 mt-2 max-h-60 overflow-y-auto rounded-2xl border border-[#E0E6DE] bg-white/95 shadow-[0_18px_45px_rgba(35,55,42,0.15)] backdrop-blur-xl">
                      {sugestoes.length > 0 ? (
                        sugestoes.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setCondominio(item.nome);
                              setCondominioSelecionado(item);
                              setErro("");
                            }}
                            disabled={carregando}
                            className="w-full border-b border-[#E9EDE8] px-4 py-3.5 text-left transition-all last:border-b-0 hover:bg-[#EEF3ED] disabled:opacity-60"
                          >
                            <div className="flex items-start gap-3">
                              <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-[#76917A]" />

                              <div className="min-w-0">
                                <p className="text-[15px] font-semibold leading-5 text-[#304438]">
                                  {item.nome}
                                </p>

                                <p className="mt-1 text-xs leading-5 text-[#89958B]">
                                  {item.endereco ||
                                    "Endereço não informado no cadastro"}
                                </p>
                              </div>
                            </div>
                          </button>
                        ))
                      ) : (
                        <p className="p-4 text-sm text-[#89958B]">
                          Nenhum condomínio encontrado.
                        </p>
                      )}
                    </div>
                  )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-1">
                <label
                  htmlFor="lembrar-me"
                  className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#647469]"
                >
                  <input
                    id="lembrar-me"
                    type="checkbox"
                    checked={lembrarMe}
                    onChange={(evento) =>
                      setLembrarMe(evento.target.checked)
                    }
                    disabled={carregando}
                    className="h-[17px] w-[17px] cursor-pointer rounded border-[#BCCABD] accent-[#587A61] focus:ring-2 focus:ring-[#829B83]/30"
                  />
                  <span>Lembrar-me</span>
                </label>

                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-[#66816C] transition hover:text-[#405F49] hover:underline"
                >
                  Esqueceu sua senha?
                </Link>
              </div>

              <button
                type="submit"
                disabled={carregando}
                className="mt-1 flex w-full items-center justify-center gap-3 rounded-2xl bg-[#587A61] px-5 py-4 text-sm font-semibold text-white shadow-[0_9px_25px_rgba(74,111,82,0.20)] transition-all hover:bg-[#496B52] hover:shadow-[0_12px_30px_rgba(74,111,82,0.27)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {carregando ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Entrando...
                  </>
                ) : (
                  <>
                    Entrar
                    <ArrowRight className="h-[18px] w-[18px]" />
                  </>
                )}
              </button>

              <div className="border-t border-[#DCE4DB] pt-5 text-center">
                <p className="text-sm text-[#849087]">
                  Primeiro acesso?{" "}
                  <Link
                    to="/register"
                    className="font-semibold text-[#C27A3D] transition hover:text-[#A9622D] hover:underline"
                  >
                    Cadastre-se aqui
                  </Link>
                </p>
              </div>
            </form>
          </section>

          <p className="mt-5 text-center text-xs text-[#718075] sm:mt-6">
            Acesso seguro à plataforma Morada Oficial.
          </p>
        </div>
      </div>
    </main>
  );
}
