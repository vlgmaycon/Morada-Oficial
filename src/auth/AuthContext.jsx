
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  doc,
  getDoc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";

import { auth, db } from "@/auth/firebase";

const AuthContext = createContext(null);

const WORKER_URL =
  "https://morada-oficial-api.vlgmaycon1.workers.dev";

/* =========================================================
   UTILITÁRIOS
========================================================= */

function normalizarEmail(valor) {
  return String(valor || "").trim().toLowerCase();
}

function normalizarStatus(valor) {
  return String(valor || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function obterIdRegistro(registro) {
  if (!registro) return "";

  return registro.id || registro._id || registro.ID || "";
}

function registroEstaAtivo(registro) {
  if (!registro) return false;

  const foiExcluido =
    registro.deleted === true ||
    String(registro.deleted || "").trim().toLowerCase() === "true";

  if (foiExcluido) return false;

  const ativo = String(registro.ativo ?? "").trim().toLowerCase();
  const active = String(registro.active ?? "").trim().toLowerCase();

  if (
    registro.ativo === false ||
    registro.active === false ||
    ativo === "false" ||
    active === "false"
  ) {
    return false;
  }

  const status = normalizarStatus(registro.status);

  const statusInativos = [
    "inativo",
    "inactive",
    "bloqueado",
    "blocked",
    "desativado",
    "arquivado",
    "archived",
    "excluido",
    "excluida",
    "deleted",
    "removed",
  ];

  return !statusInativos.includes(status);
}

function usuarioEstaAtivo(usuario) {
  return registroEstaAtivo(usuario);
}

function condominioEstaAtivo(condominio) {
  return registroEstaAtivo(condominio);
}

/* =========================================================
   IDENTIFICAR PERFIL DO USUÁRIO

   O campo role tem prioridade, seguindo a regra do Worker.
   Um perfil desconhecido nunca recebe acesso automático
   de morador.
========================================================= */

function obterPerfilUsuario(usuario) {
  const perfil = usuario?.role || usuario?.perfil || "";
  const perfilNormalizado = normalizarStatus(perfil);

  if (
    perfilNormalizado === "administrador" ||
    perfilNormalizado === "admin"
  ) {
    return "admin";
  }

  if (perfilNormalizado === "sindico") {
    return "sindico";
  }

  if (
    perfilNormalizado === "portaria" ||
    perfilNormalizado === "porteiro"
  ) {
    return "portaria";
  }

  if (
    perfilNormalizado === "financeiro" ||
    perfilNormalizado === "administradora financeira" ||
    perfilNormalizado === "administrador financeiro" ||
    perfilNormalizado === "administradora_financeira" ||
    perfilNormalizado === "administrador_financeiro"
  ) {
    return "financeiro";
  }

  if (
    perfilNormalizado === "super_admin" ||
    perfilNormalizado === "superadmin"
  ) {
    return "super_admin";
  }

  if (
    perfilNormalizado === "morador" ||
    perfilNormalizado === "residente" ||
    perfilNormalizado === "resident"
  ) {
    return "morador";
  }

  return "desconhecido";
}

function obterNomeUsuario(usuario) {
  return usuario?.nome || usuario?.name || "Usuário";
}

function obterCondominioId(usuario, condominio) {
  return (
    usuario?.condominio_id ||
    usuario?.condominioId ||
    condominio?.id ||
    ""
  );
}

function obterCondominioNome(usuario, condominio) {
  return (
    usuario?.condominio_nome ||
    usuario?.condominioNome ||
    condominio?.nome ||
    ""
  );
}

/* =========================================================
   DETECTAR TELA DE CADASTRO

   Durante o primeiro cadastro, o Firebase Authentication
   cria a sessão antes de o perfil ser gravado no Firestore.

   Nesse momento, não podemos encerrar a sessão.
========================================================= */

function estaNaTelaCadastro() {
  if (typeof window === "undefined") return false;

  return window.location.pathname.replace(/\/+$/, "") === "/register";
}

/* =========================================================
   CRIAR CONTA DA SESSÃO
========================================================= */

function criarContaDoUsuario(
  usuario,
  firebaseUser,
  condominio = null
) {
  const role = obterPerfilUsuario(usuario);

  return {
    id: obterIdRegistro(usuario) || firebaseUser?.uid || "",
    uid: firebaseUser?.uid || "",

    name: obterNomeUsuario(usuario),
    nome: obterNomeUsuario(usuario),

    email: firebaseUser?.email || usuario?.email || "",

    role,
    perfil: role,

    telefone: usuario?.telefone || "",
    cpf: usuario?.cpf || "",

    bloco: usuario?.bloco || "",
    apartamento: usuario?.apartamento || "",

    tipoUnidade: usuario?.tipoUnidade || "",
    unidadeId: usuario?.unidadeId || "",
    unidade: usuario?.unidade || null,

    condominio_id: obterCondominioId(usuario, condominio),
    condominio_nome: obterCondominioNome(usuario, condominio),

    ativo: usuarioEstaAtivo(usuario),

    foto: usuario?.foto || firebaseUser?.photoURL || "",

    dependentes: Array.isArray(usuario?.dependentes)
      ? usuario.dependentes
      : [],

    veiculos: Array.isArray(usuario?.veiculos)
      ? usuario.veiculos
      : [],

    ultimo_acesso: usuario?.ultimo_acesso || "",
  };
}

/* =========================================================
   VALIDAR LOGIN POR CPF NO WORKER
========================================================= */

async function validarLoginPorCPF(cpfInformado, senha) {
  const cpf = String(cpfInformado || "").replace(/\D/g, "");

  if (cpf.length !== 11) {
    throw new Error("CPF ou senha incorretos.");
  }

  let resposta;

  try {
    resposta = await fetch(`${WORKER_URL}/auth/login-cpf`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        cpf,
        senha,
      }),
    });
  } catch (erro) {
    console.error(
      "[LOGIN CPF] Erro de conexão:",
      erro?.message
    );

    throw new Error(
      "Não foi possível validar seu CPF no momento. Tente novamente."
    );
  }

  let resultado;

  try {
    resultado = await resposta.json();
  } catch {
    throw new Error(
      "Não foi possível validar seu CPF no momento. Tente novamente."
    );
  }

  if (
    !resposta.ok ||
    !resultado?.ok ||
    !resultado?.email
  ) {
    if (
      resultado?.error === "INVALID_CPF_LOGIN" ||
      resposta.status === 401
    ) {
      throw new Error("CPF ou senha incorretos.");
    }

    if (resposta.status === 403) {
      throw new Error(
        "Seu acesso não está autorizado. Verifique a situação do seu cadastro."
      );
    }

    throw new Error(
      "Não foi possível validar seu CPF no momento. Tente novamente."
    );
  }

  const email = normalizarEmail(resultado.email);

  if (!email || !email.includes("@")) {
    throw new Error(
      "Não foi possível identificar o e-mail vinculado ao cadastro."
    );
  }

  return email;
}

/* =========================================================
   BUSCAR USUÁRIO PELO UID
========================================================= */

async function buscarUsuarioPorUID(uid) {
  if (!uid) return null;

  const referencia = doc(db, "usuarios", uid);
  const documento = await getDoc(referencia);

  if (!documento.exists()) return null;

  return {
    id: documento.id,
    data: documento.data(),
  };
}

/* =========================================================
   BUSCAR CONDOMÍNIO PELO ID VINCULADO AO USUÁRIO
========================================================= */

async function buscarCondominioPorId(id) {
  if (!id) return null;

  const referencia = doc(
    db,
    "condominios",
    String(id)
  );

  const documento = await getDoc(referencia);

  if (!documento.exists()) return null;

  return {
    id: documento.id,
    ...documento.data(),
  };
}

/* =========================================================
   VALIDAR CONDOMÍNIO SELECIONADO
========================================================= */

async function buscarCondominio(
  usuario,
  condominioSelecionado
) {
  const condominioIdSelecionado =
    condominioSelecionado?.id || "";

  const condominioIdUsuario =
    usuario?.condominio_id ||
    usuario?.condominioId ||
    "";

  if (!condominioIdUsuario || !condominioIdSelecionado) {
    return null;
  }

  if (
    String(condominioIdUsuario) !==
    String(condominioIdSelecionado)
  ) {
    return null;
  }

  return buscarCondominioPorId(condominioIdUsuario);
}

/* =========================================================
   ATUALIZAR ÚLTIMO ACESSO
========================================================= */

async function registrarUltimoAcesso(uid) {
  const agora = new Date().toISOString();

  try {
    await updateDoc(
      doc(db, "usuarios", uid),
      {
        ultimo_acesso: agora,
      }
    );
  } catch (erro) {
    console.warn(
      "Não foi possível atualizar o último acesso:",
      erro?.code || erro?.message
    );
  }

  return agora;
}

/* =========================================================
   ENCERRAR SESSÃO COM SEGURANÇA
========================================================= */

async function encerrarSessao(uid) {
  try {
    if (
      auth.currentUser &&
      (!uid || auth.currentUser.uid === uid)
    ) {
      await signOut(auth);
    }
  } catch (erro) {
    console.error(
      "[AUTH] Erro ao encerrar sessão:",
      erro?.code || erro?.message
    );
  }
}

/* =========================================================
   PROVIDER
========================================================= */

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [carregando, setCarregando] = useState(true);

  /* =======================================================
     RESTAURAR E MONITORAR SESSÃO
  ======================================================= */

  useEffect(() => {
    let desmontado = false;
    let geracao = 0;

    let pararMonitorUsuario = null;
    let pararMonitorCondominio = null;

    function limparMonitoramento() {
      if (pararMonitorUsuario) {
        pararMonitorUsuario();
        pararMonitorUsuario = null;
      }

      if (pararMonitorCondominio) {
        pararMonitorCondominio();
        pararMonitorCondominio = null;
      }
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        const minhaGeracao = ++geracao;

        limparMonitoramento();

        if (!firebaseUser) {
          if (!desmontado) {
            setUser(null);
            setCarregando(false);
          }

          return;
        }

        if (!desmontado) {
          setCarregando(true);
        }

        let sessaoEncerrada = false;

        async function bloquearAcesso() {
          if (sessaoEncerrada) return;

          sessaoEncerrada = true;

          limparMonitoramento();

          await encerrarSessao(firebaseUser.uid);

          if (
            !desmontado &&
            minhaGeracao === geracao
          ) {
            setUser(null);
            setCarregando(false);
          }
        }

        try {
          /* ===============================================
             BUSCAR PERFIL
          =============================================== */

          const usuarioEncontrado =
            await buscarUsuarioPorUID(firebaseUser.uid);

          if (
            desmontado ||
            minhaGeracao !== geracao
          ) {
            return;
          }

          /*
            ALTERAÇÃO IMPORTANTE:

            Quando a pessoa acabou de autenticar para realizar
            o cadastro, o perfil ainda pode não existir.

            Enquanto estiver na tela /register, preservamos
            a sessão para permitir que o Worker grave o perfil.

            O acesso ao restante do aplicativo continua bloqueado,
            pois user permanece null até o perfil existir.
          */

          if (!usuarioEncontrado) {
            if (estaNaTelaCadastro()) {
              setUser(null);
              return;
            }

            await bloquearAcesso();
            return;
          }

          const dados = usuarioEncontrado.data;

          if (!usuarioEstaAtivo(dados)) {
            await bloquearAcesso();
            return;
          }

          const role = obterPerfilUsuario(dados);

          let condominioAtual = null;

          /* ===============================================
             VALIDAR CONDOMÍNIO
          =============================================== */

          if (role !== "super_admin") {
            const condominioId =
              dados.condominio_id ||
              dados.condominioId ||
              "";

            if (!condominioId) {
              await bloquearAcesso();
              return;
            }

            condominioAtual =
              await buscarCondominioPorId(condominioId);

            if (
              desmontado ||
              minhaGeracao !== geracao
            ) {
              return;
            }

            if (
              !condominioAtual ||
              !condominioEstaAtivo(condominioAtual)
            ) {
              await bloquearAcesso();
              return;
            }
          }

          /* ===============================================
             CRIAR CONTA
          =============================================== */

          const account = criarContaDoUsuario(
            {
              ...dados,
              id: usuarioEncontrado.id,
            },
            firebaseUser,
            condominioAtual
          );

          if (!desmontado) {
            setUser(account);
          }

          /* ===============================================
             MONITORAR ALTERAÇÕES DO PERFIL
          =============================================== */

          pararMonitorUsuario = onSnapshot(
            doc(db, "usuarios", firebaseUser.uid),

            async (snapshot) => {
              if (
                desmontado ||
                minhaGeracao !== geracao ||
                sessaoEncerrada
              ) {
                return;
              }

              if (!snapshot.exists()) {
                await bloquearAcesso();
                return;
              }

              const dadosAtualizados = snapshot.data();

              if (!usuarioEstaAtivo(dadosAtualizados)) {
                await bloquearAcesso();
                return;
              }

              const novoRole =
                obterPerfilUsuario(dadosAtualizados);

              if (
                novoRole === "super_admin" &&
                role !== "super_admin"
              ) {
                await bloquearAcesso();
                return;
              }

              if (
                novoRole !== "super_admin" &&
                !condominioAtual
              ) {
                await bloquearAcesso();
                return;
              }

              const contaAtualizada =
                criarContaDoUsuario(
                  {
                    ...dadosAtualizados,
                    id: snapshot.id,
                  },
                  firebaseUser,
                  condominioAtual
                );

              if (!desmontado) {
                setUser(contaAtualizada);
              }
            },

            async (erro) => {
              console.error(
                "[AUTH] Erro ao monitorar perfil:",
                erro?.code || erro?.message
              );

              if (erro?.code === "permission-denied") {
                await bloquearAcesso();
              }
            }
          );

          /* ===============================================
             MONITORAR ALTERAÇÕES DO CONDOMÍNIO
          =============================================== */

          if (
            role !== "super_admin" &&
            condominioAtual?.id
          ) {
            pararMonitorCondominio = onSnapshot(
              doc(
                db,
                "condominios",
                condominioAtual.id
              ),

              async (snapshot) => {
                if (
                  desmontado ||
                  minhaGeracao !== geracao ||
                  sessaoEncerrada
                ) {
                  return;
                }

                if (!snapshot.exists()) {
                  await bloquearAcesso();
                  return;
                }

                const dadosCondominio = {
                  id: snapshot.id,
                  ...snapshot.data(),
                };

                if (!condominioEstaAtivo(dadosCondominio)) {
                  await bloquearAcesso();
                  return;
                }

                condominioAtual = dadosCondominio;

                const usuarioAtual =
                  await buscarUsuarioPorUID(firebaseUser.uid);

                if (
                  desmontado ||
                  minhaGeracao !== geracao ||
                  sessaoEncerrada
                ) {
                  return;
                }

                if (
                  !usuarioAtual ||
                  !usuarioEstaAtivo(usuarioAtual.data)
                ) {
                  await bloquearAcesso();
                  return;
                }

                const contaAtualizada =
                  criarContaDoUsuario(
                    {
                      ...usuarioAtual.data,
                      id: usuarioAtual.id,
                    },
                    firebaseUser,
                    condominioAtual
                  );

                if (!desmontado) {
                  setUser(contaAtualizada);
                }
              },

              async (erro) => {
                console.error(
                  "[AUTH] Erro ao monitorar condomínio:",
                  erro?.code || erro?.message
                );

                if (erro?.code === "permission-denied") {
                  await bloquearAcesso();
                }
              }
            );
          }
        } catch (erro) {
          console.error(
            "[AUTH] Erro ao restaurar sessão:",
            erro?.code || erro?.message
          );

          await bloquearAcesso();
        } finally {
          if (
            !desmontado &&
            minhaGeracao === geracao &&
            !sessaoEncerrada
          ) {
            setCarregando(false);
          }
        }
      }
    );

    return () => {
      desmontado = true;
      geracao++;

      limparMonitoramento();
      unsubscribe();
    };
  }, []);

  /* =======================================================
     LOGIN
  ======================================================= */

  async function login(
    identificador,
    password,
    condominioSelecionado = null
  ) {
    const valor = String(identificador || "").trim();
    const senha = String(password || "");

    if (!valor) {
      throw new Error("Informe seu CPF ou e-mail.");
    }

    if (!senha) {
      throw new Error("Informe sua senha.");
    }

    try {
      let firebaseUser = null;
      let usuarioFirestore = null;

      /* ===============================================
         LOGIN POR E-MAIL
      =============================================== */

      if (valor.includes("@")) {
        const email = normalizarEmail(valor);

        const resultado = await signInWithEmailAndPassword(
          auth,
          email,
          senha
        );

        firebaseUser = resultado.user;

        usuarioFirestore = await buscarUsuarioPorUID(
          firebaseUser.uid
        );
      }

      /* ===============================================
         LOGIN POR CPF
      =============================================== */

      else {
        const emailUsuario = await validarLoginPorCPF(
          valor,
          senha
        );

        const resultado = await signInWithEmailAndPassword(
          auth,
          emailUsuario,
          senha
        );

        firebaseUser = resultado.user;

        usuarioFirestore = await buscarUsuarioPorUID(
          firebaseUser.uid
        );
      }

      /* ===============================================
         VALIDAR DOCUMENTO DO USUÁRIO
      =============================================== */

      if (!usuarioFirestore) {
        throw new Error(
          "A conta foi autenticada, mas o cadastro correspondente não foi encontrado."
        );
      }

      const dados = usuarioFirestore.data;

      if (!usuarioEstaAtivo(dados)) {
        throw new Error("Usuário inativo.");
      }

      const role = obterPerfilUsuario(dados);

      if (role === "desconhecido") {
        throw new Error(
          "O perfil desta conta não está configurado corretamente."
        );
      }

      /* ===============================================
         SUPER ADMIN
      =============================================== */

      if (role === "super_admin") {
        if (condominioSelecionado) {
          throw new Error(
            "O Super Admin não deve selecionar um condomínio."
          );
        }

        const account = criarContaDoUsuario(
          {
            ...dados,
            id: usuarioFirestore.id,
          },
          firebaseUser
        );

        account.ultimo_acesso =
          await registrarUltimoAcesso(firebaseUser.uid);

        setUser(account);

        return account;
      }

      /* ===============================================
         EXIGIR CONDOMÍNIO
      =============================================== */

      if (!condominioSelecionado) {
        throw new Error(
          "Selecione seu condomínio para acessar a plataforma."
        );
      }

      /* ===============================================
         VALIDAR VÍNCULO
      =============================================== */

      const condominioIdUsuario =
        dados.condominio_id ||
        dados.condominioId ||
        "";

      if (!condominioIdUsuario) {
        throw new Error(
          "Este usuário ainda não possui um condomínio vinculado."
        );
      }

      if (
        String(condominioIdUsuario) !==
        String(condominioSelecionado.id)
      ) {
        throw new Error(
          "O condomínio selecionado não corresponde ao cadastro deste usuário."
        );
      }

      const condominioEncontrado =
        await buscarCondominio(
          {
            ...dados,
            id: usuarioFirestore.id,
          },
          condominioSelecionado
        );

      if (!condominioEncontrado) {
        throw new Error(
          "O condomínio selecionado não foi encontrado."
        );
      }

      if (!condominioEstaAtivo(condominioEncontrado)) {
        throw new Error(
          "Este condomínio está inativo ou arquivado."
        );
      }

      /* ===============================================
         CRIAR SESSÃO
      =============================================== */

      const account = criarContaDoUsuario(
        {
          ...dados,
          id: usuarioFirestore.id,
        },
        firebaseUser,
        condominioEncontrado
      );

      account.ultimo_acesso =
        await registrarUltimoAcesso(firebaseUser.uid);

      setUser(account);

      return account;
    } catch (error) {
      console.error(
        "[LOGIN] Falha:",
        error?.code || error?.message
      );

      try {
        await signOut(auth);
      } catch {
        // Ignora falha durante o encerramento da sessão.
      }

      setUser(null);

      throw error;
    }
  }

  /* =======================================================
     LOGOUT
  ======================================================= */

  async function logout() {
    try {
      await signOut(auth);
    } catch (error) {
      console.error(
        "[AUTH] Erro ao sair:",
        error?.code || error?.message
      );
    } finally {
      setUser(null);
    }
  }

  /* =======================================================
     CONTEXTO
  ======================================================= */

  const valor = {
    user,
    carregando,
    login,
    logout,

    isAdmin: user?.role === "admin",
    isMorador: user?.role === "morador",
    isSindico: user?.role === "sindico",
    isPortaria: user?.role === "portaria",
    isFinanceiro: user?.role === "financeiro",
    isSuperAdmin: user?.role === "super_admin",

    condominioId: user?.condominio_id || "",
    condominioNome: user?.condominio_nome || "",

    unidadeId: user?.unidadeId || "",
    apartamento: user?.apartamento || "",
    bloco: user?.bloco || "",

    perfil: user?.perfil || "",
    telefone: user?.telefone || "",
    cpf: user?.cpf || "",

    nome: user?.nome || user?.name || "",

    dependentes: user?.dependentes || [],
    veiculos: user?.veiculos || [],

    ativo: user?.ativo !== false,
  };

  return (
    <AuthContext.Provider value={valor}>
      {children}
    </AuthContext.Provider>
  );
}

/* =========================================================
   HOOK
========================================================= */

export default function useAuth() {
  return useContext(AuthContext);
}
