
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  doc,
  getDoc,
} from "firebase/firestore";

import {
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

import { auth, db } from "@/auth/firebase";

import logoLogin from "@/assets/logo-morada-admin.png";
import fundoLogin from "@/assets/fundo-morada-login-novo.png";

/* =========================================================
   LOGIN EXCLUSIVO DO SUPER ADMIN
========================================================= */

export default function MinhaAreaLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  /* =======================================================
     AUTENTICAÇÃO E VALIDAÇÃO DE PERMISSÃO
  ======================================================= */

  async function handleSubmit(evento) {
    evento.preventDefault();

    if (carregando) return;

    setErro("");

    const emailNormalizado = email.trim().toLowerCase();

    if (!emailNormalizado || !senha) {
      setErro("Informe seu e-mail e sua senha.");
      return;
    }

    setCarregando(true);

    try {
      /* AUTENTICAR NO FIREBASE */

      const resultado = await signInWithEmailAndPassword(
        auth,
        emailNormalizado,
        senha
      );

      const usuario = resultado.user;

      /* BUSCAR PERFIL NO FIRESTORE */

      const referencia = doc(
        db,
        "usuarios",
        usuario.uid
      );

      const documento = await getDoc(referencia);

      /* VALIDAR EXISTÊNCIA DO PERFIL */

      if (!documento.exists()) {
        await signOut(auth);

        setErro(
          "Esta conta não possui acesso à Minha Área."
        );

        return;
      }

      const dados = documento.data();

      /* VALIDAR PERMISSÃO E STATUS */

      const autorizado =
        dados.role === "super_admin" &&
        dados.ativo === true;

      if (!autorizado) {
        await signOut(auth);

        setErro(
          "Esta conta não possui permissão para acessar esta área."
        );

        return;
      }

      /* ACESSO AUTORIZADO */

      navigate("/minha-area", {
        replace: true,
      });

    } catch (erroFirebase) {
      console.error(
        "Erro no login da Minha Área:",
        erroFirebase?.code || erroFirebase?.message
      );

      if (
        erroFirebase.code === "auth/invalid-credential" ||
        erroFirebase.code === "auth/wrong-password" ||
        erroFirebase.code === "auth/user-not-found"
      ) {
        setErro("E-mail ou senha inválidos.");
      } else if (
        erroFirebase.code === "auth/too-many-requests"
      ) {
        setErro(
          "Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente."
        );
      } else if (
        erroFirebase.code === "auth/network-request-failed"
      ) {
        setErro(
          "Não foi possível conectar ao servidor. Verifique sua internet."
        );
      } else {
        setErro(
          "Não foi possível realizar o acesso. Tente novamente."
        );
      }
    } finally {
      setCarregando(false);
    }
  }

  /* =======================================================
     INTERFACE
  ======================================================= */

  return (
    <main className="relative isolate min-h-[100svh] overflow-x-clip bg-[#F8F0E8] text-[#304438]">

      {/* FUNDO */}

      <img
        src={fundoLogin}
        alt="Condomínio residencial"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-[100svh] w-full object-cover object-center"
        fetchPriority="high"
      />

      {/* CONTEÚDO */}

      <div className="relative z-10 mx-auto flex min-h-[100svh] w-full max-w-[1600px] items-center justify-center px-4 py-8 sm:px-8 sm:py-10 lg:justify-end lg:px-14 xl:px-20">

        <div className="w-full max-w-[520px] lg:mr-[2vw]">

          {/* CARD */}

          <section className="rounded-[28px] border border-[#EADFD3] bg-[#F8F0E8]/95 p-6 shadow-[0_20px_60px_rgba(77,62,43,0.16)] backdrop-blur-2xl sm:rounded-[32px] sm:p-9 lg:p-10">

            {/* LOGO */}

            <div className="mb-8 flex justify-center">
              <img
                src={logoLogin}
                alt="Morada Oficial"
                className="h-auto w-full max-w-[300px] object-contain"
              />
            </div>

            {/* TÍTULO */}

            <div className="mb-8 text-center">

              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF2E9] text-[#71896F]">
                <ShieldCheck
                  className="h-6 w-6"
                  strokeWidth={1.8}
                />
              </div>

              <h1 className="text-[27px] font-semibold leading-tight tracking-tight text-[#304438] sm:text-[30px]">
                Minha Área
              </h1>

              <p className="mt-2 text-sm leading-6 text-[#718075]">
                Acesso restrito à administração da plataforma.
              </p>

            </div>

            {/* ERRO */}

            {erro && (
              <div
                role="alert"
                className="mb-5 rounded-2xl border border-[#B96B5D]/20 bg-[#B96B5D]/10 px-4 py-3 text-sm leading-5 text-[#934D43]"
              >
                {erro}
              </div>
            )}

            {/* FORMULÁRIO */}

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              {/* E-MAIL */}

              <div>
                <div className="relative">

                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#829286]" />

                  <input
                    type="email"
                    value={email}
                    onChange={(evento) => {
                      setEmail(evento.target.value);
                      setErro("");
                    }}
                    placeholder="E-mail"
                    aria-label="E-mail"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    required
                    disabled={carregando}
                    className="w-full rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 pl-12 pr-4 text-sm text-[#304438] outline-none transition-all placeholder:text-[#9AA69C] focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:cursor-not-allowed disabled:opacity-60"
                  />

                </div>
              </div>

              {/* SENHA */}

              <div>
                <div className="relative">

                  <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#829286]" />

                  <input
                    type={mostrarSenha ? "text" : "password"}
                    value={senha}
                    onChange={(evento) => {
                      setSenha(evento.target.value);
                      setErro("");
                    }}
                    placeholder="Senha"
                    aria-label="Senha"
                    autoComplete="current-password"
                    required
                    disabled={carregando}
                    className="w-full rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 pl-12 pr-12 text-sm text-[#304438] outline-none transition-all placeholder:text-[#9AA69C] focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:cursor-not-allowed disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setMostrarSenha((valor) => !valor)
                    }
                    disabled={carregando}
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
              </div>

              {/* BOTÃO */}

              <button
                type="submit"
                disabled={carregando}
                className="mt-2 flex min-h-[54px] w-full items-center justify-center gap-3 rounded-2xl bg-[#587A61] px-5 py-4 text-sm font-semibold text-white shadow-[0_9px_25px_rgba(74,111,82,0.20)] transition-all hover:bg-[#496B52] hover:shadow-[0_12px_30px_rgba(74,111,82,0.27)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {carregando ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Verificando...
                  </>
                ) : (
                  <>
                    Entrar
                    <ArrowRight className="h-[18px] w-[18px]" />
                  </>
                )}
              </button>

            </form>

            {/* AVISO DE SEGURANÇA */}

            <div className="mt-7 rounded-2xl border border-[#E8E3D9] bg-[#F1EAE0] p-4">

              <div className="flex items-start gap-3">

                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#71896F]" />

                <p className="text-xs leading-5 text-[#777B70]">
                  Esta área é exclusiva para o Super Admin da
                  plataforma Morada Oficial. O acesso é validado
                  individualmente pelo sistema.
                </p>

              </div>

            </div>

          </section>

          {/* RODAPÉ */}

          <p className="mt-5 text-center text-xs text-[#718075]">
            Acesso seguro à plataforma Morada Oficial.
          </p>

        </div>

      </div>

    </main>
  );
}
