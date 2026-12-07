
import React, { useEffect, useState } from "react";

import { Link } from "react-router-dom";
import { sendPasswordResetEmail } from "firebase/auth";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
} from "lucide-react";

import { auth } from "@/auth/firebase";

import fundoLogin from "@/assets/fundo-morada-login-novo.png";
import logoMorada from "@/assets/logo-morada-login-app.png";

/* =========================================================
   RECUPERAÇÃO DE SENHA
========================================================= */

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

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

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    const emailNormalizado = email.trim();

    if (!emailNormalizado) return;

    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, emailNormalizado);
    } catch (error) {
      console.error(
        "[RECUPERAÇÃO DE SENHA] Não foi possível concluir a solicitação:",
        error?.code || error?.message
      );

      // Por segurança, a interface não revela se o e-mail existe no cadastro.
    } finally {
      setLoading(false);
      setSent(true);
    }
  }

  return (
    <main
      id="morada-forgot-root"
      className="fixed inset-0 isolate h-[100dvh] w-full overflow-hidden overscroll-none bg-[#F8F0E8] text-[#304438]"
    >
      {/* FUNDO FIXO */}

      <img
        id="morada-forgot-fundo"
        src={fundoLogin}
        alt="Condomínio residencial"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center"
        fetchPriority="high"
      />

      {/* CONTEÚDO FIXO */}

      <div
        id="morada-forgot-conteudo"
        className="absolute inset-0 z-10 flex h-full w-full items-center justify-center overflow-hidden px-4 sm:px-8 lg:justify-end lg:px-14 xl:px-20"
      >
        <div
          id="morada-forgot-coluna"
          className="w-full max-w-[580px] lg:mr-[2vw]"
        >
          <section
            id="morada-forgot-card"
            className="w-full rounded-[28px] border border-[#EADFD3] bg-[#F8F0E8]/95 p-6 shadow-[0_20px_60px_rgba(77,62,43,0.16)] backdrop-blur-2xl sm:rounded-[32px] sm:p-9 lg:p-10"
          >
            {/* LOGO E TÍTULO */}

            <div className="mb-7 flex flex-col items-center text-center sm:mb-8">
              <div className="relative mb-5 h-[min(155px,calc((100vw_-_80px)_/_2))] w-full sm:h-[170px] lg:h-[185px]">
                <img
                  src={logoMorada}
                  alt="Morada Oficial"
                  className="absolute left-1/2 top-1/2 h-full w-[calc(100%+16px)] max-w-[520px] -translate-x-1/2 -translate-y-1/2 object-contain"
                />
              </div>

              <h1 className="text-[27px] font-semibold leading-tight tracking-tight text-[#304438] sm:text-[30px]">
                Recuperar senha
              </h1>

              <p className="mt-1 max-w-[390px] text-sm leading-5 text-[#718075]">
                Informe seu e-mail para receber o link de redefinição.
              </p>
            </div>

            {/* MENSAGEM DE CONFIRMAÇÃO */}

            {sent ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl border border-[#829B83]/20 bg-[#829B83]/10 px-5 py-5 text-center"
              >
                <CheckCircle2 className="mx-auto h-9 w-9 text-[#66816C]" />

                <p className="mt-3 text-sm leading-6 text-[#526357]">
                  Se existir uma conta com esse e-mail, você receberá um link
                  para redefinir sua senha em breve. Verifique também sua caixa
                  de spam.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#829286]" />

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoFocus
                    placeholder="E-mail"
                    aria-label="E-mail"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 pl-12 pr-4 text-sm text-[#304438] outline-none transition-all placeholder:text-[#9AA69C] focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:cursor-not-allowed disabled:opacity-60"
                    required
                    disabled={loading}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-1 flex w-full items-center justify-center gap-3 rounded-2xl bg-[#587A61] px-5 py-4 text-sm font-semibold text-white shadow-[0_9px_25px_rgba(74,111,82,0.20)] transition-all hover:bg-[#496B52] hover:shadow-[0_12px_30px_rgba(74,111,82,0.27)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      Enviar link de recuperação
                      <ArrowRight className="h-[18px] w-[18px]" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* VOLTAR PARA LOGIN */}

            <div className="mt-5 border-t border-[#DCE4DB] pt-5 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#66816C] transition hover:text-[#405F49] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar para login
              </Link>
            </div>
          </section>

          <p className="mt-5 text-center text-xs text-[#718075] sm:mt-6">
            Acesso seguro à plataforma Morada Oficial.
          </p>
        </div>
      </div>
    </main>
  );
}
