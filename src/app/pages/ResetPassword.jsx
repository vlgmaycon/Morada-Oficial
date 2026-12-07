
import React, { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  verifyPasswordResetCode,
  confirmPasswordReset,
} from "firebase/auth";

import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
} from "lucide-react";

import { auth } from "@/auth/firebase";

import fundoLogin from "@/assets/fundo-morada-login-novo.png";
import logoMorada from "@/assets/logo-morada-login-app.png";

/* =========================================================
   COMPONENTE
========================================================= */

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const oobCode = searchParams.get("oobCode");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmacao, setMostrarConfirmacao] =
    useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [verificandoLink, setVerificandoLink] = useState(
    Boolean(oobCode)
  );

  const [linkValido, setLinkValido] = useState(false);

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
     VERIFICAR LINK DO FIREBASE
  ======================================================= */

  useEffect(() => {
    let ativo = true;

    async function verificarLink() {
      if (!oobCode) {
        setVerificandoLink(false);
        setLinkValido(false);
        return;
      }

      setVerificandoLink(true);

      try {
        await verifyPasswordResetCode(auth, oobCode);

        if (ativo) {
          setLinkValido(true);
        }
      } catch (errorFirebase) {
        console.error(
          "Erro ao verificar link de redefinição:",
          errorFirebase
        );

        if (ativo) {
          setLinkValido(false);
        }
      } finally {
        if (ativo) {
          setVerificandoLink(false);
        }
      }
    }

    verificarLink();

    return () => {
      ativo = false;
    };
  }, [oobCode]);

  /* =======================================================
     REDEFINIR SENHA
  ======================================================= */

  async function handleSubmit(evento) {
    evento.preventDefault();

    if (loading) return;

    setError("");

    if (!oobCode) {
      setError(
        "O link de recuperação é inválido ou está ausente."
      );
      return;
    }

    if (newPassword.length < 6) {
      setError(
        "A senha deve ter pelo menos 6 caracteres."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setLoading(true);

    try {
      await confirmPasswordReset(
        auth,
        oobCode,
        newPassword
      );

      navigate("/login", {
        replace: true,
      });
    } catch (errorFirebase) {
      console.error(
        "Erro ao redefinir senha:",
        errorFirebase
      );

      if (
        errorFirebase.code ===
        "auth/expired-action-code"
      ) {
        setError(
          "Este link de recuperação expirou. Solicite um novo link."
        );
      } else if (
        errorFirebase.code ===
        "auth/invalid-action-code"
      ) {
        setError(
          "Este link de recuperação é inválido ou já foi utilizado."
        );
      } else if (
        errorFirebase.code ===
        "auth/weak-password"
      ) {
        setError(
          "A nova senha é muito fraca. Escolha uma senha mais segura."
        );
      } else {
        setError(
          "Não foi possível redefinir a senha. Tente novamente."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  /* =======================================================
     TÍTULOS
  ======================================================= */

  const titulo = verificandoLink
    ? "Verificando link"
    : !oobCode || !linkValido
      ? "Link inválido"
      : "Nova senha";

  /* =======================================================
     RENDERIZAÇÃO
  ======================================================= */

  return (
    <main
      id="morada-reset-password-root"
      className="fixed inset-0 isolate h-[100dvh] w-full overflow-hidden overscroll-none bg-[#F8F0E8] text-[#304438]"
    >
      {/* FUNDO */}

      <img
        id="morada-reset-password-fundo"
        src={fundoLogin}
        alt="Condomínio residencial"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center"
        fetchPriority="high"
      />

      {/* CONTEÚDO */}

      <div
        id="morada-reset-password-conteudo"
        className="absolute inset-0 z-10 flex h-full w-full items-center justify-center overflow-hidden px-4 sm:px-8 lg:justify-end lg:px-14 xl:px-20"
      >
        <div
          id="morada-reset-password-coluna"
          className="w-full max-w-[580px] lg:mr-[2vw]"
        >
          <section
            id="morada-reset-password-card"
            className="w-full rounded-[28px] border border-[#EADFD3] bg-[#F8F0E8]/95 p-6 shadow-[0_20px_60px_rgba(77,62,43,0.16)] backdrop-blur-2xl sm:rounded-[32px] sm:p-9 lg:p-10"
          >
            {/* LOGO E TÍTULO */}

            <div className="mb-5 flex flex-col items-center text-center sm:mb-6">
              <div className="relative mb-5 h-[min(155px,calc((100vw_-_80px)_/_2))] w-full sm:h-[170px] lg:h-[185px]">
                <img
                  src={logoMorada}
                  alt="Morada Oficial"
                  className="absolute left-1/2 top-1/2 h-full w-[calc(100%+16px)] max-w-[520px] -translate-x-1/2 -translate-y-1/2 object-contain"
                />
              </div>

              <h1 className="text-[27px] font-semibold leading-tight tracking-tight text-[#304438] sm:text-[30px]">
                {titulo}
              </h1>
            </div>

            {/* VERIFICANDO LINK */}

            {verificandoLink && (
              <div className="flex flex-col items-center justify-center py-5 text-center">
                <Loader2 className="mb-4 h-8 w-8 animate-spin text-[#66816C]" />

                <p className="text-sm leading-6 text-[#718075]">
                  Aguarde enquanto verificamos seu link de recuperação.
                </p>
              </div>
            )}

            {/* LINK INVÁLIDO */}

            {!verificandoLink &&
              (!oobCode || !linkValido) && (
                <div className="text-center">
                  <div className="mb-5 flex justify-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#B96B5D]/10">
                      <AlertTriangle className="h-8 w-8 text-[#B96B5D]" />
                    </div>
                  </div>

                  <p className="text-sm leading-6 text-[#718075]">
                    O link utilizado não pode mais ser usado.
                    Solicite um novo e-mail para redefinir sua senha.
                  </p>

                  <Link
                    to="/forgot-password"
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#587A61] px-5 py-4 text-sm font-semibold text-white shadow-[0_9px_25px_rgba(74,111,82,0.20)] transition-all hover:bg-[#496B52] active:scale-[0.99]"
                  >
                    Solicitar novo link
                    <ArrowRight className="h-[18px] w-[18px]" />
                  </Link>
                </div>
              )}

            {/* FORMULÁRIO DE NOVA SENHA */}

            {!verificandoLink &&
              oobCode &&
              linkValido && (
                <>
                  <p className="mb-5 text-center text-sm leading-6 text-[#718075]">
                    Digite e confirme sua nova senha para
                    acessar novamente sua conta.
                  </p>

                  {error && (
                    <div
                      role="alert"
                      className="mb-4 rounded-2xl border border-[#B96B5D]/20 bg-[#B96B5D]/10 px-4 py-3 text-sm leading-5 text-[#934D43]"
                    >
                      {error}
                    </div>
                  )}

                  <form
                    onSubmit={handleSubmit}
                    className="space-y-4"
                  >
                    {/* NOVA SENHA */}

                    <div>
                      <label
                        htmlFor="password"
                        className="mb-2 block text-sm font-medium text-[#405347]"
                      >
                        Nova senha
                      </label>

                      <div className="relative">
                        <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#829286]" />

                        <input
                          id="password"
                          type={
                            mostrarSenha ? "text" : "password"
                          }
                          autoComplete="new-password"
                          placeholder="Digite sua nova senha"
                          aria-label="Nova senha"
                          value={newPassword}
                          onChange={(evento) => {
                            setNewPassword(evento.target.value);
                            setError("");
                          }}
                          className="w-full rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 pl-12 pr-12 text-sm text-[#304438] outline-none transition-all placeholder:text-[#9AA69C] focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:cursor-not-allowed disabled:opacity-60"
                          required
                          minLength={6}
                          disabled={loading}
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setMostrarSenha((valor) => !valor)
                          }
                          disabled={loading}
                          className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-xl p-2 text-[#829286] transition-all hover:bg-[#829B83]/10 hover:text-[#405F49] disabled:opacity-50"
                          aria-label={
                            mostrarSenha
                              ? "Ocultar senha"
                              : "Mostrar senha"
                          }
                        >
                          {mostrarSenha ? (
                            <EyeOff className="h-5 w-5" />
                          ) : (
                            <Eye className="h-5 w-5" />
                          )}
                        </button>
                      </div>

                      <p className="mt-2 text-xs text-[#849087]">
                        A senha deve ter pelo menos 6 caracteres.
                      </p>
                    </div>

                    {/* CONFIRMAR SENHA */}

                    <div>
                      <label
                        htmlFor="confirm"
                        className="mb-2 block text-sm font-medium text-[#405347]"
                      >
                        Confirmar senha
                      </label>

                      <div className="relative">
                        <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#829286]" />

                        <input
                          id="confirm"
                          type={
                            mostrarConfirmacao
                              ? "text"
                              : "password"
                          }
                          autoComplete="new-password"
                          placeholder="Confirme sua nova senha"
                          aria-label="Confirmar senha"
                          value={confirmPassword}
                          onChange={(evento) => {
                            setConfirmPassword(evento.target.value);
                            setError("");
                          }}
                          className="w-full rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 pl-12 pr-12 text-sm text-[#304438] outline-none transition-all placeholder:text-[#9AA69C] focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:cursor-not-allowed disabled:opacity-60"
                          required
                          minLength={6}
                          disabled={loading}
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setMostrarConfirmacao((valor) => !valor)
                          }
                          disabled={loading}
                          className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-xl p-2 text-[#829286] transition-all hover:bg-[#829B83]/10 hover:text-[#405F49] disabled:opacity-50"
                          aria-label={
                            mostrarConfirmacao
                              ? "Ocultar confirmação"
                              : "Mostrar confirmação"
                          }
                        >
                          {mostrarConfirmacao ? (
                            <EyeOff className="h-5 w-5" />
                          ) : (
                            <Eye className="h-5 w-5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* BOTÃO */}

                    <button
                      type="submit"
                      disabled={loading}
                      className="mt-1 flex w-full items-center justify-center gap-3 rounded-2xl bg-[#587A61] px-5 py-4 text-sm font-semibold text-white shadow-[0_9px_25px_rgba(74,111,82,0.20)] transition-all hover:bg-[#496B52] hover:shadow-[0_12px_30px_rgba(74,111,82,0.27)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Redefinindo...
                        </>
                      ) : (
                        <>
                          Redefinir senha
                          <ArrowRight className="h-[18px] w-[18px]" />
                        </>
                      )}
                    </button>

                    {/* VOLTAR AO LOGIN */}

                    <div className="border-t border-[#DCE4DB] pt-5 text-center">
                      <p className="text-sm text-[#849087]">
                        Lembrou sua senha?{" "}
                        <Link
                          to="/login"
                          className="font-semibold text-[#C27A3D] transition hover:text-[#A9622D] hover:underline"
                        >
                          Voltar ao login
                        </Link>
                      </p>
                    </div>
                  </form>
                </>
              )}
          </section>

          <p className="mt-5 text-center text-xs text-[#718075] sm:mt-6">
            Acesso seguro à plataforma Morada Oficial.
          </p>
        </div>
      </div>
    </main>
  );
}
