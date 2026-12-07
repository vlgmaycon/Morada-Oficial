
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
  onAuthStateChanged,
} from "firebase/auth";

import {
  collection,
  getDocs,
  doc,
  getDoc,
} from "firebase/firestore";

import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";

import { auth, db } from "@/auth/firebase";

import fundoLogin from "@/assets/fundo-morada-login-novo.png";
import logoMorada from "@/assets/logo-morada-login-app.png";

const API_URL =
  "https://morada-oficial-api.vlgmaycon1.workers.dev";

/* =========================================================
   UTILITÁRIOS
========================================================= */

function somenteNumeros(valor = "") {
  return String(valor).replace(/\D/g, "");
}

function normalizarTexto(valor = "") {
  return String(valor || "").trim();
}

function normalizarEmail(valor = "") {
  return String(valor || "").trim().toLowerCase();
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

function formatarTelefone(valor = "") {
  const numeros = somenteNumeros(valor).slice(0, 11);

  if (numeros.length <= 2) return numeros;

  if (numeros.length <= 10) {
    return numeros.replace(
      /(\d{2})(\d{0,4})(\d{0,4})/,
      (_, ddd, inicio, fim) =>
        `(${ddd}) ${inicio}${fim ? `-${fim}` : ""}`
    );
  }

  return numeros.replace(
    /(\d{2})(\d{5})(\d{0,4})/,
    (_, ddd, inicio, fim) =>
      `(${ddd}) ${inicio}${fim ? `-${fim}` : ""}`
  );
}

function condominioEstaAtivo(condominio) {
  if (!condominio) return false;

  if (
    condominio.ativo === false ||
    String(condominio.ativo).toLowerCase() === "false"
  ) {
    return false;
  }

  const status = String(condominio.status || "")
    .trim()
    .toLowerCase();

  return ![
    "inativo",
    "inactive",
    "arquivado",
    "archived",
  ].includes(status);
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

  return [
    condominio.endereco?.rua,
    condominio.numero || condominio.endereco?.numero,
    condominio.bairro || condominio.endereco?.bairro,
    condominio.cidade || condominio.endereco?.cidade,
    condominio.estado || condominio.endereco?.estado,
    condominio.cep || condominio.endereco?.cep,
  ]
    .filter(Boolean)
    .join(" - ");
}

function obterProvedor(usuario) {
  const provedores = usuario?.providerData?.map(
    (item) => item.providerId
  ) || [];

  if (provedores.includes("google.com")) {
    return "google";
  }

  return "password";
}

function mensagemErroCadastro(codigo) {
  const mensagens = {
    INVALID_SESSION:
      "Sua sessão não pôde ser validada. Entre novamente e tente continuar.",

    INVALID_RESIDENT_NAME:
      "Informe seu nome completo.",

    INVALID_CPF:
      "O CPF informado não é válido. Confira os números.",

    CPF_ALREADY_EXISTS:
      "Este CPF já possui cadastro no Morada Oficial.",

    PROFILE_ALREADY_EXISTS:
      "Esta conta já possui um perfil cadastrado. Utilize a tela de login.",

    REGISTRATION_CONFLICT:
      "O cadastro encontrou um conflito. Verifique se os dados já foram registrados.",

    INVALID_PHONE:
      "Confira o número de telefone informado.",

    INVALID_RESIDENT_DATA:
      "Confira o condomínio e os dados da sua unidade.",

    CONDO_NOT_FOUND:
      "Condomínio não encontrado. Selecione um condomínio disponível na lista.",

    CONDO_INACTIVE:
      "Este condomínio está inativo ou arquivado e não aceita novos cadastros.",

    RATE_LIMITED:
      "Muitas tentativas de cadastro. Aguarde um pouco e tente novamente.",

    RATE_LIMIT_NOT_CONFIGURED:
      "A proteção de segurança do cadastro ainda não está configurada no servidor.",

    RATE_LIMIT_UNAVAILABLE:
      "Não foi possível verificar a segurança do cadastro. Tente novamente.",

    GOOGLE_PERMISSION_DENIED:
      "O servidor não conseguiu concluir a operação. Entre em contato com o suporte.",

    SERVER_NOT_CONFIGURED:
      "O servidor ainda não está configurado para concluir o cadastro.",

    PROFILE_CREATE_FAILED:
      "Não foi possível salvar seu cadastro. Tente novamente.",

    FIRESTORE_READ_FAILED:
      "Não foi possível consultar os dados do condomínio.",

    CPF_LOOKUP_FAILED:
      "Não foi possível verificar a disponibilidade do CPF.",

    NOT_AUTHORIZED:
      "Este método de autenticação não está autorizado para o cadastro.",

    INVALID_JSON:
      "Não foi possível processar os dados enviados. Tente novamente.",
  };

  return mensagens[codigo] ||
    "Não foi possível concluir o cadastro. Tente novamente.";
}

/* =========================================================
   COMPONENTE PRINCIPAL
========================================================= */

export default function Register() {
  const [dados, setDados] = useState({
    nome: "",
    cpf: "",
    telefone: "",
    email: "",
    bloco: "",
    apartamento: "",
    tipoUnidade: "Apartamento",
    senha: "",
    confirmarSenha: "",
  });

  const [condominioTexto, setCondominioTexto] = useState("");
  const [condominioSelecionado, setCondominioSelecionado] =
    useState(null);

  const [condominios, setCondominios] = useState([]);

  const [usuarioAutenticado, setUsuarioAutenticado] =
    useState(null);

  const [provedorSelecionado, setProvedorSelecionado] =
    useState("");

  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [mostrarConfirmacao, setMostrarConfirmacao] =
    useState(false);

  const [carregandoCondominios, setCarregandoCondominios] =
    useState(true);

  const [carregando, setCarregando] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const usandoGoogle = provedorSelecionado === "google";

  const termoCondominio = condominioTexto
    .trim()
    .toLowerCase();

  const tipoApartamento = dados.tipoUnidade === "Apartamento";

  const configuracaoUnidade = {
    Apartamento: {
      placeholder: "Número do apartamento",
      exemplo: "Ex.: 205",
    },
    Casa: {
      placeholder: "Número da casa",
      exemplo: "Ex.: Casa 12",
    },
    Sala: {
      placeholder: "Número da sala",
      exemplo: "Ex.: Sala 05",
    },
    "Unidade comercial": {
      placeholder: "Número da unidade comercial",
      exemplo: "Ex.: Loja 02",
    },
    "Outra unidade": {
      placeholder: "Identificação da unidade",
      exemplo: "Informe sua unidade",
    },
  };

  const unidadeAtual =
    configuracaoUnidade[dados.tipoUnidade] ||
    configuracaoUnidade["Outra unidade"];

  /* =======================================================
     IMPEDIR DESLOCAMENTO HORIZONTAL
     PRESERVAR ROLAGEM VERTICAL NATURAL
  ======================================================= */

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    const overflowAnterior = {
      html: html.style.overflowX,
      body: body.style.overflowX,
    };

    html.style.overflowX = "hidden";
    body.style.overflowX = "hidden";

    return () => {
      html.style.overflowX = overflowAnterior.html;
      body.style.overflowX = overflowAnterior.body;
    };
  }, []);

  /* =======================================================
     RECUPERAR SESSÃO DE CADASTRO INCOMPLETO
  ======================================================= */

  useEffect(() => {
    const cancelar = onAuthStateChanged(auth, (usuario) => {
      if (!usuario) {
        setUsuarioAutenticado(null);
        setProvedorSelecionado("");
        return;
      }

      setUsuarioAutenticado(usuario);

      const provedor = obterProvedor(usuario);

      setProvedorSelecionado(provedor);

      setDados((atual) => ({
        ...atual,
        nome: atual.nome || usuario.displayName || "",
        email: usuario.email || atual.email,
      }));
    });

    return () => cancelar();
  }, []);

  /* =======================================================
     CARREGAR CONDOMÍNIOS PÚBLICOS
  ======================================================= */

  useEffect(() => {
    let ativo = true;

    async function carregarCondominios() {
      try {
        setCarregandoCondominios(true);

        const resultado = await getDocs(
          collection(db, "condominios_publicos")
        );

        if (!ativo) return;

        const lista = resultado.docs
          .map((documento) => {
            const dadosCondominio = documento.data();

            return {
              id: documento.id,
              ...dadosCondominio,
              nome:
                dadosCondominio.nome ||
                "Condomínio sem nome",
              endereco:
                obterEnderecoCondominio(dadosCondominio),
            };
          })
          .filter(condominioEstaAtivo)
          .sort((a, b) =>
            a.nome.localeCompare(b.nome, "pt-BR")
          );

        setCondominios(lista);
      } catch (error) {
        console.error(
          "[CADASTRO] Erro ao consultar condomínios:",
          error?.code || error?.message
        );

        if (ativo) {
          setErro(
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

  const sugestoes = useMemo(() => {
    if (!termoCondominio) return [];

    return condominios.filter((item) => {
      const nome = String(item.nome || "").toLowerCase();
      const endereco = String(item.endereco || "").toLowerCase();

      return (
        nome.includes(termoCondominio) ||
        endereco.includes(termoCondominio)
      );
    });
  }, [condominios, termoCondominio]);

  /* =======================================================
     ALTERAR CAMPOS
  ======================================================= */

  function alterarCampo(evento) {
    const { name, value } = evento.target;

    let novoValor = value;

    if (name === "cpf") {
      novoValor = formatarCPF(value);
    }

    if (name === "telefone") {
      novoValor = formatarTelefone(value);
    }

    setDados((atual) => {
      const novosDados = {
        ...atual,
        [name]: novoValor,
      };

      if (name === "tipoUnidade") {
        novosDados.bloco = "";
        novosDados.apartamento = "";
      }

      return novosDados;
    });

    setErro("");
    setSucesso("");
  }

  /* =======================================================
     AUTENTICAÇÃO GOOGLE
  ======================================================= */

  async function entrarComGoogle() {
    if (carregando) return;

    setErro("");
    setSucesso("");
    setCarregando(true);

    try {
      const provedor = new GoogleAuthProvider();

      provedor.setCustomParameters({
        prompt: "select_account",
      });

      const resultado = await signInWithPopup(
        auth,
        provedor
      );

      const usuario = resultado.user;

      const perfilExistente = await getDoc(
        doc(db, "usuarios", usuario.uid)
      );

      if (perfilExistente.exists()) {
        setUsuarioAutenticado(null);
        setProvedorSelecionado("");
        setErro(
          "Esta conta Google já possui cadastro. Utilize a tela de login."
        );

        return;
      }

      setUsuarioAutenticado(usuario);
      setProvedorSelecionado("google");

      setDados((atual) => ({
        ...atual,
        nome: usuario.displayName || atual.nome,
        email: usuario.email || atual.email,
      }));

      setSucesso(
        "Conta Google conectada. Complete os dados abaixo para finalizar seu cadastro."
      );
    } catch (error) {
      console.error(
        "[CADASTRO GOOGLE] Erro:",
        error?.code || error?.message
      );

      if (
        error?.code === "auth/popup-closed-by-user"
      ) {
        setErro("A autenticação Google foi cancelada.");
      } else if (
        error?.code === "auth/account-exists-with-different-credential"
      ) {
        setErro(
          "Este e-mail já está associado a outro método de acesso. Utilize a forma de login já cadastrada."
        );
      } else {
        setErro(
          "Não foi possível autenticar pelo Google. Tente novamente."
        );
      }
    } finally {
      setCarregando(false);
    }
  }

  /* =======================================================
     VALIDAR FORMULÁRIO
  ======================================================= */

  function validarFormulario() {
    const nome = normalizarTexto(dados.nome);
    const cpf = somenteNumeros(dados.cpf);
    const telefone = somenteNumeros(dados.telefone);
    const email = normalizarEmail(dados.email);

    if (nome.split(/\s+/).filter(Boolean).length < 2) {
      throw new Error("Informe seu nome completo.");
    }

    if (cpf.length !== 11) {
      throw new Error("Informe um CPF completo.");
    }

    if (telefone.length < 10 || telefone.length > 11) {
      throw new Error("Informe um telefone válido.");
    }

    if (!email || !email.includes("@")) {
      throw new Error("Informe um e-mail válido.");
    }

    if (!condominioSelecionado?.id) {
      throw new Error("Selecione seu condomínio na lista.");
    }

    if (tipoApartamento && !normalizarTexto(dados.bloco)) {
      throw new Error("Informe seu bloco ou torre.");
    }

    if (!normalizarTexto(dados.apartamento)) {
      throw new Error(
        `Informe ${unidadeAtual.placeholder.toLowerCase()}.`
      );
    }

    if (!dados.tipoUnidade) {
      throw new Error("Selecione o tipo da sua unidade.");
    }

    if (!auth.currentUser && !usandoGoogle) {
      if (dados.senha.length < 8) {
        throw new Error(
          "Sua senha deve ter pelo menos 8 caracteres."
        );
      }

      if (dados.senha !== dados.confirmarSenha) {
        throw new Error("As senhas informadas não coincidem.");
      }
    }
  }

  /* =======================================================
     OBTER OU RECUPERAR CONTA TRADICIONAL
  ======================================================= */

  async function obterUsuarioTradicional() {
    if (auth.currentUser) {
      const usuarioAtual = auth.currentUser;

      if (
        normalizarEmail(usuarioAtual.email) !==
        normalizarEmail(dados.email)
      ) {
        throw new Error(
          "Existe outra conta autenticada. Saia dela antes de continuar."
        );
      }

      return usuarioAtual;
    }

    const email = normalizarEmail(dados.email);

    try {
      const resultado = await createUserWithEmailAndPassword(
        auth,
        email,
        dados.senha
      );

      const usuario = resultado.user;

      await updateProfile(usuario, {
        displayName: normalizarTexto(dados.nome),
      });

      setUsuarioAutenticado(usuario);
      setProvedorSelecionado("password");

      return usuario;
    } catch (error) {
      if (error?.code !== "auth/email-already-in-use") {
        throw error;
      }

      const resultado = await signInWithEmailAndPassword(
        auth,
        email,
        dados.senha
      );

      const usuario = resultado.user;

      const perfilExistente = await getDoc(
        doc(db, "usuarios", usuario.uid)
      );

      if (perfilExistente.exists()) {
        throw new Error("PROFILE_ALREADY_EXISTS");
      }

      setUsuarioAutenticado(usuario);
      setProvedorSelecionado("password");

      if (!usuario.displayName) {
        await updateProfile(usuario, {
          displayName: normalizarTexto(dados.nome),
        });
      }

      return usuario;
    }
  }

  /* =======================================================
     ENVIAR CADASTRO AO WORKER
  ======================================================= */

  async function enviarCadastro(usuario) {
    if (!usuario) {
      throw new Error("INVALID_SESSION");
    }

    const perfilExistente = await getDoc(
      doc(db, "usuarios", usuario.uid)
    );

    if (perfilExistente.exists()) {
      throw new Error("PROFILE_ALREADY_EXISTS");
    }

    const idToken = await usuario.getIdToken(true);

    const resposta = await fetch(
      `${API_URL}/auth/register-resident`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          nome: normalizarTexto(dados.nome),
          cpf: somenteNumeros(dados.cpf),
          telefone: somenteNumeros(dados.telefone),
          condominioId: condominioSelecionado.id,

          bloco: tipoApartamento
            ? normalizarTexto(dados.bloco)
            : "Único",

          apartamento: normalizarTexto(dados.apartamento),
          tipoUnidade: normalizarTexto(dados.tipoUnidade),
        }),
      }
    );

    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok || !resultado.ok) {
      throw new Error(
        resultado.error || "PROFILE_CREATE_FAILED"
      );
    }

    return resultado;
  }

  /* =======================================================
     CONCLUIR CADASTRO
  ======================================================= */

  async function handleSubmit(evento) {
    evento.preventDefault();

    if (carregando) return;

    setErro("");
    setSucesso("");

    try {
      setCarregando(true);

      validarFormulario();

      let usuario = auth.currentUser;

      if (!usuario && usandoGoogle) {
        throw new Error("INVALID_SESSION");
      }

      if (!usuario && !usandoGoogle) {
        usuario = await obterUsuarioTradicional();
      }

      if (usuario) {
        const provedor = obterProvedor(usuario);

        setUsuarioAutenticado(usuario);
        setProvedorSelecionado(provedor);
      }

      await enviarCadastro(usuario);

      if (obterProvedor(usuario) !== "google") {
        try {
          await sendEmailVerification(usuario);
        } catch (erroEmail) {
          console.warn(
            "[CADASTRO] Não foi possível enviar verificação:",
            erroEmail?.code || erroEmail?.message
          );
        }
      }

      setSucesso(
        "Cadastro concluído! Estamos preparando seu acesso."
      );

      window.location.replace("/morador");

    } catch (error) {
      console.error(
        "[CADASTRO] Erro:",
        error?.code || error?.message
      );

      if (error?.code === "auth/invalid-email") {
        setErro("O e-mail informado é inválido.");
      } else if (
        error?.code === "auth/weak-password"
      ) {
        setErro(
          "A senha escolhida é muito fraca. Utilize uma senha mais segura."
        );
      } else if (
        error?.code === "auth/invalid-credential" ||
        error?.code === "auth/wrong-password" ||
        error?.code === "auth/user-not-found"
      ) {
        setErro(
          "Não foi possível entrar na conta existente. Confira o e-mail e a senha."
        );
      } else if (
        error?.message === "PROFILE_ALREADY_EXISTS"
      ) {
        setErro(
          "Esta conta já possui cadastro. Utilize a tela de login."
        );
      } else if (
        error?.message === "INVALID_SESSION"
      ) {
        setErro(
          "Sua autenticação expirou. Entre novamente e refaça o cadastro."
        );
      } else if (
        error?.message?.startsWith("Informe") ||
        error?.message?.startsWith("Selecione") ||
        error?.message?.startsWith("Existe")
      ) {
        setErro(error.message);
      } else {
        setErro(
          mensagemErroCadastro(
            error?.message || error?.code
          )
        );
      }
    } finally {
      setCarregando(false);
    }
  }

  /* =======================================================
     RENDERIZAÇÃO
  ======================================================= */

  return (
    <main
      className="relative isolate min-h-[100svh] w-full max-w-full touch-pan-y overflow-x-clip bg-[#F8F0E8] text-[#304438]"
    >
      {/* FUNDO FIXO — NÃO ACOMPANHA A ROLAGEM */}

      <img
        src={fundoLogin}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-[100svh] w-full object-cover object-center"
        fetchPriority="high"
      />

      {/* CONTEÚDO CENTRALIZADO NO CELULAR E À DIREITA NO DESKTOP */}

      <div
        className="relative z-10 mx-auto flex min-h-[100svh] w-full min-w-0 max-w-[1600px] items-center justify-center overflow-x-clip px-4 py-8 sm:px-8 sm:py-10 lg:justify-end lg:px-14 xl:px-20"
      >
        <div
          className="w-full max-w-[620px] min-w-0 lg:mr-[2vw]"
        >
          {/* CARD COM A MESMA TONALIDADE DO LOGIN */}

          <div
            className="min-w-0 rounded-[28px] border border-[#EADFD3] bg-[#F8F0E8]/95 p-6 shadow-[0_20px_60px_rgba(77,62,43,0.16)] backdrop-blur-2xl sm:rounded-[32px] sm:p-9 lg:p-10"
          >

            {/* LOGO E TÍTULO */}

            <div className="mb-8 flex flex-col items-center text-center">

              <img
                src={logoMorada}
                alt="Morada Oficial"
                className="mb-5 h-auto max-h-[155px] w-full max-w-[500px] object-contain sm:max-h-[170px]"
              />

              <h1 className="text-[27px] font-semibold leading-tight tracking-tight text-[#304438] sm:text-[30px]">
                Primeiro acesso
              </h1>

              <p className="mt-2 max-w-md text-sm leading-6 text-[#718075]">
                Cadastre seus dados para acessar a área do morador.
              </p>

            </div>

            {/* MENSAGENS */}

            {erro && (
              <div
                role="alert"
                className="mb-5 rounded-2xl border border-[#B96B5D]/20 bg-[#B96B5D]/10 px-4 py-3 text-sm leading-5 text-[#934D43]"
              >
                {erro}
              </div>
            )}

            {sucesso && (
              <div
                role="status"
                className="mb-5 rounded-2xl border border-[#6F9272]/30 bg-[#6F9272]/10 px-4 py-3 text-sm leading-5 text-[#405F49]"
              >
                {sucesso}
              </div>
            )}

            {/* GOOGLE */}

            {!usuarioAutenticado && (
              <button
                type="button"
                onClick={entrarComGoogle}
                disabled={carregando}
                className="mb-7 flex min-h-[54px] w-full items-center justify-center gap-3 rounded-2xl border border-[#D5DED5] bg-white/80 px-5 py-3 text-sm font-semibold text-[#405347] transition-all hover:border-[#A6B9A5] hover:bg-white disabled:opacity-60"
              >
                <svg
                  viewBox="0 0 48 48"
                  className="block h-5 w-5 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.6-4.1 6l6.6 5.1c3.9-3.6 6.1-8.9 6.1-14.8Z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4l-6.8 5.2C8.9 39.4 16 44 24 44Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M12.6 27.6c-.4-1.2-.7-2.4-.7-3.6s.2-2.5.7-3.6l-6.8-5.2C4.5 18 3.8 21 3.8 24s.7 6 2 8.8l6.8-5.2Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M24 9.6c3 0 5.7 1 7.8 3l5.8-5.8C34.1 3.5 29.5 1.5 24 1.5 16 1.5 8.9 6.1 5.8 13.2l6.8 5.2C14.2 13.2 18.7 9.6 24 9.6Z"
                  />
                </svg>

                Continuar com Google
              </button>
            )}

            {/* CONTA GOOGLE CONECTADA */}

            {usandoGoogle && usuarioAutenticado && (
              <div className="mb-7 flex items-center gap-3 rounded-2xl border border-[#6F9272]/25 bg-[#6F9272]/10 p-4">

                <CheckCircle2 className="h-6 w-6 shrink-0 text-[#587A61]" />

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#405F49]">
                    Conta Google conectada
                  </p>

                  <p className="mt-1 break-all text-xs text-[#718075]">
                    {dados.email}
                  </p>
                </div>

              </div>
            )}

            {/* CONTA TRADICIONAL RECUPERADA */}

            {usuarioAutenticado && !usandoGoogle && (
              <div className="mb-7 flex items-center gap-3 rounded-2xl border border-[#6F9272]/25 bg-[#6F9272]/10 p-4">

                <CheckCircle2 className="h-6 w-6 shrink-0 text-[#587A61]" />

                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#405F49]">
                    Conta autenticada
                  </p>

                  <p className="mt-1 break-all text-xs text-[#718075]">
                    Continue preenchendo os dados para finalizar seu cadastro.
                  </p>
                </div>

              </div>
            )}

            {/* FORMULÁRIO */}

            <form
              onSubmit={handleSubmit}
              className="space-y-7"
            >

              {/* 1. DADOS PESSOAIS */}

              <section className="space-y-3">

                <TituloSecao titulo="Dados pessoais" />

                <Campo
                  icon={<UserRound />}
                  name="nome"
                  ariaLabel="Nome completo"
                  placeholder="Nome completo"
                  value={dados.nome}
                  onChange={alterarCampo}
                  disabled={carregando}
                  autoComplete="name"
                  required
                />

                <Campo
                  icon={<UserRound />}
                  name="cpf"
                  ariaLabel="CPF"
                  placeholder="CPF — 000.000.000-00"
                  value={dados.cpf}
                  onChange={alterarCampo}
                  disabled={carregando}
                  inputMode="numeric"
                  autoComplete="off"
                  required
                />

                <Campo
                  icon={<Phone />}
                  name="telefone"
                  ariaLabel="Telefone"
                  placeholder="Telefone — (00) 00000-0000"
                  value={dados.telefone}
                  onChange={alterarCampo}
                  disabled={carregando}
                  inputMode="tel"
                  autoComplete="tel"
                  required
                />

              </section>

              {/* 2. E-MAIL E ACESSO */}

              <section className="space-y-3">

                <TituloSecao titulo="E-mail" />

                <Campo
                  icon={<Mail />}
                  name="email"
                  type="email"
                  ariaLabel="E-mail"
                  placeholder="Seu e-mail"
                  value={dados.email}
                  onChange={alterarCampo}
                  disabled={
                    carregando ||
                    usandoGoogle ||
                    Boolean(usuarioAutenticado)
                  }
                  autoCapitalize="none"
                  autoComplete="email"
                  required
                />

                {!usuarioAutenticado && !usandoGoogle && (
                  <div className="space-y-3 pt-1">

                    <Campo
                      icon={<LockKeyhole />}
                      name="senha"
                      type={mostrarSenha ? "text" : "password"}
                      ariaLabel="Senha"
                      placeholder="Crie uma senha com pelo menos 8 caracteres"
                      value={dados.senha}
                      onChange={alterarCampo}
                      disabled={carregando}
                      autoComplete="new-password"
                      required
                      right={
                        <button
                          type="button"
                          onClick={() =>
                            setMostrarSenha((valor) => !valor)
                          }
                          aria-label={
                            mostrarSenha
                              ? "Ocultar senha"
                              : "Mostrar senha"
                          }
                          className="rounded-xl p-2 text-[#829286] transition hover:bg-[#829B83]/10"
                        >
                          {mostrarSenha ? (
                            <EyeOff className="h-5 w-5" />
                          ) : (
                            <Eye className="h-5 w-5" />
                          )}
                        </button>
                      }
                    />

                    <Campo
                      icon={<LockKeyhole />}
                      name="confirmarSenha"
                      type={
                        mostrarConfirmacao ? "text" : "password"
                      }
                      ariaLabel="Confirmar senha"
                      placeholder="Confirme sua senha"
                      value={dados.confirmarSenha}
                      onChange={alterarCampo}
                      disabled={carregando}
                      autoComplete="new-password"
                      required
                      right={
                        <button
                          type="button"
                          onClick={() =>
                            setMostrarConfirmacao((valor) => !valor)
                          }
                          aria-label={
                            mostrarConfirmacao
                              ? "Ocultar senha"
                              : "Mostrar senha"
                          }
                          className="rounded-xl p-2 text-[#829286] transition hover:bg-[#829B83]/10"
                        >
                          {mostrarConfirmacao ? (
                            <EyeOff className="h-5 w-5" />
                          ) : (
                            <Eye className="h-5 w-5" />
                          )}
                        </button>
                      }
                    />

                  </div>
                )}

              </section>

              {/* 3. ENDEREÇO */}

              <section className="space-y-3">

                <TituloSecao titulo="Endereço" />

                {/* CONDOMÍNIO */}

                <div className="relative">

                  <div className="relative">

                    <Building2 className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#829286]" />

                    <input
                      id="condominio"
                      type="text"
                      aria-label="Condomínio"
                      placeholder="Selecione seu condomínio"
                      value={condominioTexto}
                      onChange={(evento) => {
                        setCondominioTexto(evento.target.value);
                        setCondominioSelecionado(null);
                        setErro("");
                      }}
                      disabled={carregando}
                      autoComplete="off"
                      required
                      className="w-full min-w-0 rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 pl-12 pr-4 text-sm text-[#304438] outline-none transition-all placeholder:text-[#9AA69C] focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:opacity-60"
                    />

                  </div>

                  {carregandoCondominios && (
                    <p className="mt-2 text-xs text-[#829087]">
                      Carregando condomínios...
                    </p>
                  )}

                  {condominioSelecionado && (
                    <p className="mt-2 flex items-center gap-2 text-xs font-medium text-[#587A61]">
                      <CheckCircle2 className="h-4 w-4" />
                      Condomínio selecionado: {condominioSelecionado.nome}
                    </p>
                  )}

                  {!condominioSelecionado &&
                    termoCondominio &&
                    !carregandoCondominios && (
                      <div className="absolute left-0 right-0 z-30 mt-2 max-h-60 overflow-y-auto rounded-2xl border border-[#D5DED5] bg-[#FFF9F0]/[0.98] shadow-[0_18px_45px_rgba(35,55,42,0.15)] backdrop-blur-xl">

                        {sugestoes.length > 0 ? (
                          sugestoes.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setCondominioTexto(item.nome);
                                setCondominioSelecionado(item);
                                setErro("");
                              }}
                              className="w-full border-b border-[#E4EAE2] px-4 py-3 text-left transition-all last:border-b-0 hover:bg-[#EAF0E8]"
                            >
                              <p className="text-sm font-semibold text-[#304438]">
                                {item.nome}
                              </p>

                              <p className="mt-1 text-xs leading-5 text-[#89958B]">
                                {item.endereco ||
                                  "Endereço não informado"}
                              </p>
                            </button>
                          ))
                        ) : (
                          <p className="p-4 text-sm text-[#89958B]">
                            Nenhum condomínio disponível encontrado.
                          </p>
                        )}

                      </div>
                    )}

                </div>

                {/* TIPO DE UNIDADE */}

                <SelectCampo
                  name="tipoUnidade"
                  ariaLabel="Tipo de unidade"
                  value={dados.tipoUnidade}
                  onChange={alterarCampo}
                  disabled={carregando}
                  options={[
                    {
                      value: "Apartamento",
                      label: "Apartamento",
                    },
                    {
                      value: "Casa",
                      label: "Casa",
                    },
                    {
                      value: "Sala",
                      label: "Sala",
                    },
                    {
                      value: "Unidade comercial",
                      label: "Unidade comercial",
                    },
                    {
                      value: "Outra unidade",
                      label: "Outra unidade",
                    },
                  ]}
                />

                {/* CAMPOS CONDICIONAIS */}

                {tipoApartamento ? (
                  <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">

                    <Campo
                      icon={<Building2 />}
                      name="bloco"
                      ariaLabel="Bloco"
                      placeholder="Bloco ou torre"
                      value={dados.bloco}
                      onChange={alterarCampo}
                      disabled={carregando}
                      required
                    />

                    <Campo
                      icon={<Building2 />}
                      name="apartamento"
                      ariaLabel="Número do apartamento"
                      placeholder="Número"
                      value={dados.apartamento}
                      onChange={alterarCampo}
                      disabled={carregando}
                      required
                    />

                  </div>
                ) : (
                  <Campo
                    icon={<Building2 />}
                    name="apartamento"
                    ariaLabel={unidadeAtual.placeholder}
                    placeholder={unidadeAtual.placeholder}
                    value={dados.apartamento}
                    onChange={alterarCampo}
                    disabled={carregando}
                    required
                  />
                )}

              </section>

              {/* BOTÃO */}

              <button
                type="submit"
                disabled={carregando || carregandoCondominios}
                className="mt-3 flex min-h-[58px] w-full items-center justify-center gap-3 rounded-2xl bg-[#C27A3D] px-5 py-4 text-sm font-semibold text-white shadow-[0_9px_25px_rgba(194,122,61,0.20)] transition-all hover:bg-[#A9622D] hover:shadow-[0_12px_30px_rgba(194,122,61,0.27)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >

                {carregando ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Concluindo cadastro...
                  </>
                ) : (
                  <>
                    {usuarioAutenticado
                      ? "Continuar meu cadastro"
                      : "Criar minha conta"}

                    <ArrowRight className="h-[18px] w-[18px]" />
                  </>
                )}

              </button>

              {/* LOGIN */}

              <div className="border-t border-[#DCE4DB] pt-5 text-center">

                <p className="text-sm text-[#849087]">
                  Já possui uma conta?{" "}

                  <Link
                    to="/login"
                    className="font-semibold text-[#C27A3D] transition hover:text-[#A9622D] hover:underline"
                  >
                    Entrar
                  </Link>
                </p>

              </div>

            </form>

          </div>

          <p className="mt-5 text-center text-xs text-[#718075]">
            Acesso seguro à plataforma Morada Oficial.
          </p>

        </div>

      </div>

    </main>
  );
}

/* =========================================================
   TÍTULO DAS SEÇÕES
========================================================= */

function TituloSecao({ titulo }) {
  return (
    <div className="flex items-center gap-3 pb-1">
      <span className="h-5 w-1 rounded-full bg-[#829B83]" />

      <h2 className="text-[15px] font-semibold tracking-wide text-[#405347]">
        {titulo}
      </h2>
    </div>
  );
}

/* =========================================================
   CAMPO PADRÃO
========================================================= */

function Campo({
  icon,
  name,
  value,
  onChange,
  type = "text",
  placeholder = "",
  required = false,
  disabled = false,
  inputMode,
  autoCapitalize,
  autoComplete,
  ariaLabel,
  right,
}) {
  return (
    <div className="relative min-w-0">

      {icon && (
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#829286]">
          {React.cloneElement(icon, {
            className: "h-5 w-5",
          })}
        </span>
      )}

      <input
        id={name}
        name={name}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        required={required}
        disabled={disabled}
        inputMode={inputMode}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete || "off"}
        className={`w-full min-w-0 rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 ${
          icon ? "pl-12" : "pl-4"
        } ${
          right ? "pr-12" : "pr-4"
        } text-sm text-[#304438] outline-none transition-all placeholder:text-[#9AA69C] focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:cursor-not-allowed disabled:opacity-60`}
      />

      {right && (
        <span className="absolute right-2 top-1/2 -translate-y-1/2">
          {right}
        </span>
      )}

    </div>
  );
}

/* =========================================================
   SELETOR PADRONIZADO
========================================================= */

function SelectCampo({
  name,
  value,
  onChange,
  options = [],
  disabled = false,
  ariaLabel,
}) {
  return (
    <div className="relative min-w-0">

      <Building2 className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#829286]" />

      <select
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        disabled={disabled}
        aria-label={ariaLabel}
        style={{
          colorScheme: "light",
          accentColor: "#6F9272",
        }}
        className="w-full min-w-0 appearance-none rounded-2xl border border-[#D5DED5] bg-white/75 py-3.5 pl-12 pr-12 text-sm text-[#304438] outline-none transition-all focus:border-[#829B83] focus:bg-white focus:ring-4 focus:ring-[#829B83]/10 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {options.map((opcao) => (
          <option
            key={opcao.value}
            value={opcao.value}
            className="bg-[#FFF9F0] text-[#304438]"
          >
            {opcao.label}
          </option>
        ))}
      </select>

      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#829286]" />

    </div>
  );
}
