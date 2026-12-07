
import { db } from "@/auth/firebase";

import {
  collection,
  doc,
  getDocs,
  getDoc,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

import {
  getAuth,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";

const CONDOMINIOS_COLLECTION = "condominios";
const CATALOGO_PUBLICO_COLLECTION = "condominios_publicos";

/* ======================================================
   UTILITÁRIOS
====================================================== */

function normalizarEmail(valor = "") {
  return String(valor).trim().toLowerCase();
}

function normalizarTexto(valor = "") {
  return String(valor || "").trim();
}

function gerarIdentificadorAdministrativo(nome = "") {
  const nomeNormalizado = String(nome)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  return `admin+${nomeNormalizado || "condominio"}`;
}

/* ======================================================
   REAUTENTICAÇÃO DO SUPER ADMIN
====================================================== */

async function confirmarSenhaSuperAdmin(senha) {
  const senhaInformada = String(senha || "");

  if (!senhaInformada) {
    throw new Error(
      "Informe sua senha para confirmar esta operação."
    );
  }

  const auth = getAuth();
  const usuarioAtual = auth.currentUser;

  if (!usuarioAtual || !usuarioAtual.email) {
    throw new Error(
      "Não foi possível identificar o usuário autenticado."
    );
  }

  const credencial = EmailAuthProvider.credential(
    usuarioAtual.email,
    senhaInformada
  );

  try {
    await reauthenticateWithCredential(
      usuarioAtual,
      credencial
    );
  } catch (erro) {
    if (
      erro.code === "auth/wrong-password" ||
      erro.code === "auth/invalid-credential" ||
      erro.code === "auth/invalid-login-credentials"
    ) {
      throw new Error("A senha informada está incorreta.");
    }

    if (erro.code === "auth/too-many-requests") {
      throw new Error(
        "Muitas tentativas. Aguarde um pouco e tente novamente."
      );
    }

    throw new Error(
      "Não foi possível confirmar sua senha. Tente novamente."
    );
  }
}

/*
 * O catálogo público contém somente os campos necessários
 * para localizar um condomínio na tela de login.
 *
 * Dados pessoais e administrativos permanecem privados.
 */

function criarDadosPublicos(dados = {}) {
  return {
    nome: normalizarTexto(dados.nome) || "Condomínio sem nome",

    endereco:
      typeof dados.endereco === "string"
        ? dados.endereco
        : String(dados.endereco?.rua || ""),

    numero: String(dados.numero || ""),
    bairro: String(dados.bairro || ""),
    cidade: String(dados.cidade || ""),
    estado: String(dados.estado || ""),
    cep: String(dados.cep || ""),
    ativo: dados.ativo !== false,
  };
}

/* ======================================================
   LISTAR TODOS OS CONDOMÍNIOS PRIVADOS
   Uso previsto: Minha Área / Super Admin.
====================================================== */

export async function listarCondominios() {
  const consulta = query(
    collection(db, CONDOMINIOS_COLLECTION),
    orderBy("createdAt", "desc")
  );

  const snapshot = await getDocs(consulta);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
}

/* ======================================================
   BUSCAR UM CONDOMÍNIO PRIVADO
====================================================== */

export async function buscarCondominio(id) {
  if (!id) {
    throw new Error(
      "Não foi possível identificar o condomínio."
    );
  }

  const referencia = doc(
    db,
    CONDOMINIOS_COLLECTION,
    id
  );

  const snapshot = await getDoc(referencia);

  if (!snapshot.exists()) return null;

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

/* ======================================================
   CRIAR CONDOMÍNIO
   Grava o documento privado e o catálogo público.
====================================================== */

export async function criarCondominio(dados) {
  const nome = normalizarTexto(dados?.nome);

  const nomeResponsavelAdmin = normalizarTexto(
    dados?.nomeResponsavelAdmin
  );

  const emailResponsavelAdmin = normalizarEmail(
    dados?.emailResponsavelAdmin
  );

  if (!nome) {
    throw new Error("Informe o nome do condomínio.");
  }

  if (!nomeResponsavelAdmin) {
    throw new Error(
      "Informe o nome do responsável administrativo."
    );
  }

  if (!emailResponsavelAdmin) {
    throw new Error(
      "Informe o e-mail do responsável administrativo."
    );
  }

  const {
    acessoAdministrativo: _acessoInformado,
    ...dadosCondominio
  } = dados;

  const referenciaPrivada = doc(
    collection(db, CONDOMINIOS_COLLECTION)
  );

  const referenciaPublica = doc(
    db,
    CATALOGO_PUBLICO_COLLECTION,
    referenciaPrivada.id
  );

  const dadosPrivados = {
    ...dadosCondominio,

    nome,

    nomeResponsavelAdmin,

    email: normalizarEmail(dadosCondominio.email),

    emailResponsavelAdmin,

    ativo: dadosCondominio.ativo !== false,

    acessoAdministrativo: {
      identificador: gerarIdentificadorAdministrativo(nome),

      status: "pendente",

      nomeResponsavelAdmin,

      emailResponsavelAdmin,

      adminUid: null,

      primeiroAcessoConcluido: false,
    },

    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);

  batch.set(referenciaPrivada, dadosPrivados);

  batch.set(
    referenciaPublica,
    criarDadosPublicos(dadosPrivados)
  );

  await batch.commit();

  return {
    id: referenciaPrivada.id,
  };
}

/* ======================================================
   EDITAR CONDOMÍNIO
   Mantém sincronizado o catálogo público.
====================================================== */

export async function editarCondominio(id, dados) {
  if (!id) {
    throw new Error(
      "Não foi possível identificar o condomínio para edição."
    );
  }

  const referenciaPrivada = doc(
    db,
    CONDOMINIOS_COLLECTION,
    id
  );

  const snapshot = await getDoc(referenciaPrivada);

  if (!snapshot.exists()) {
    throw new Error(
      "Condomínio não encontrado para edição."
    );
  }

  const dadosAtuais = snapshot.data();

  const {
    acessoAdministrativo: _acessoInformado,
    ...dadosRecebidos
  } = dados;

  const dadosAtualizacao = {
    ...dadosRecebidos,
  };

  if (dadosRecebidos.nome !== undefined) {
    dadosAtualizacao.nome = normalizarTexto(
      dadosRecebidos.nome
    );
  }

  if (dadosRecebidos.nomeResponsavelAdmin !== undefined) {
    dadosAtualizacao.nomeResponsavelAdmin = normalizarTexto(
      dadosRecebidos.nomeResponsavelAdmin
    );
  }

  if (dadosRecebidos.emailResponsavelAdmin !== undefined) {
    dadosAtualizacao.emailResponsavelAdmin = normalizarEmail(
      dadosRecebidos.emailResponsavelAdmin
    );
  }

  if (dadosRecebidos.email !== undefined) {
    dadosAtualizacao.email = normalizarEmail(
      dadosRecebidos.email
    );
  }

  const dadosAtualizados = {
    ...dadosAtuais,
    ...dadosAtualizacao,
  };

  const acessoAtual = dadosAtuais.acessoAdministrativo;

  /*
   * Enquanto o acesso estiver pendente, mantém os metadados
   * administrativos sincronizados com os dados do condomínio.
   *
   * Um acesso já configurado não é recriado automaticamente.
   */

  if (!acessoAtual || acessoAtual.status === "pendente") {
    const nomeResponsavelAdmin = normalizarTexto(
      dadosAtualizados.nomeResponsavelAdmin ||
        acessoAtual?.nomeResponsavelAdmin
    );

    const emailResponsavelAdmin = normalizarEmail(
      dadosAtualizados.emailResponsavelAdmin ||
        acessoAtual?.emailResponsavelAdmin
    );

    dadosAtualizacao.acessoAdministrativo = {
      ...(acessoAtual || {}),

      identificador: gerarIdentificadorAdministrativo(
        dadosAtualizados.nome
      ),

      status: acessoAtual?.status || "pendente",

      nomeResponsavelAdmin,

      emailResponsavelAdmin,

      adminUid: acessoAtual?.adminUid ?? null,

      primeiroAcessoConcluido:
        acessoAtual?.primeiroAcessoConcluido ?? false,
    };

    dadosAtualizados.acessoAdministrativo =
      dadosAtualizacao.acessoAdministrativo;
  }

  dadosAtualizacao.updatedAt = serverTimestamp();

  const referenciaPublica = doc(
    db,
    CATALOGO_PUBLICO_COLLECTION,
    id
  );

  const batch = writeBatch(db);

  batch.update(referenciaPrivada, dadosAtualizacao);

  batch.set(
    referenciaPublica,
    criarDadosPublicos(dadosAtualizados)
  );

  await batch.commit();

  return {
    id,
  };
}

/* ======================================================
   ALTERAR STATUS DO CONDOMÍNIO
   Exige confirmação da senha do Super Admin.
   Preserva todos os documentos e vínculos.
====================================================== */

async function alterarStatusCondominio(id, ativo, senha) {
  if (!id) {
    throw new Error(
      "Não foi possível identificar o condomínio."
    );
  }

  if (typeof ativo !== "boolean") {
    throw new Error(
      "O status informado para o condomínio é inválido."
    );
  }

  // Confirma a senha antes de qualquer alteração.
  await confirmarSenhaSuperAdmin(senha);

  const referenciaPrivada = doc(
    db,
    CONDOMINIOS_COLLECTION,
    id
  );

  const referenciaPublica = doc(
    db,
    CATALOGO_PUBLICO_COLLECTION,
    id
  );

  const snapshot = await getDoc(referenciaPrivada);

  if (!snapshot.exists()) {
    throw new Error(
      "O condomínio não foi encontrado."
    );
  }

  const dadosAtuais = snapshot.data();

  const dadosAtualizados = {
    ...dadosAtuais,
    ativo,
  };

  /*
   * Atualiza o documento privado e o catálogo público
   * na mesma operação.
   *
   * Nenhum usuário, unidade ou histórico é apagado.
   */

  const batch = writeBatch(db);

  batch.update(referenciaPrivada, {
    ativo,
    status: ativo ? "Ativo" : "Inativo",
    updatedAt: serverTimestamp(),
  });

  batch.set(
    referenciaPublica,
    criarDadosPublicos(dadosAtualizados)
  );

  await batch.commit();

  return {
    id,
    ativo,
    arquivado: !ativo,
    reativado: ativo,
  };
}

/* ======================================================
   ARQUIVAR CONDOMÍNIO
   Exige senha e preserva todos os vínculos.
====================================================== */

export async function arquivarCondominio(id, senha) {
  return alterarStatusCondominio(id, false, senha);
}

/* ======================================================
   REATIVAR CONDOMÍNIO
   Exige senha e recupera os vínculos existentes.
====================================================== */

export async function reativarCondominio(id, senha) {
  return alterarStatusCondominio(id, true, senha);
}

/* ======================================================
   COMPATIBILIDADE COM O NOME ANTIGO
   Não exclui documentos: apenas arquiva.
====================================================== */

export async function excluirCondominio(id, senha) {
  return arquivarCondominio(id, senha);
}
