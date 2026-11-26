import { auth } from "@/auth/firebase";

const API_URL =
  "https://morada-oficial-api.vlgmaycon1.workers.dev";

const SUPER_ADMIN_UID =
  "sr6kVVHbavZQqpqbTDfwaaccmgh2";

/* ======================================================
   MENSAGENS DE ERRO
====================================================== */

const MENSAGENS_ERRO = {
  EMAIL_EXISTS:
    "Já existe uma conta com esse e-mail no Firebase Authentication.",

  AUTH_REQUIRED:
    "Sua sessão não foi identificada. Entre novamente.",

  INVALID_SESSION:
    "Sua sessão expirou ou não é válida. Entre novamente.",

  NOT_AUTHORIZED:
    "Seu perfil não possui autorização para realizar esta consulta ou operação.",

  SUPER_ADMIN_PROTECTED:
    "O cadastro do Super Admin não pode ser alterado ou excluído.",

  SERVER_NOT_CONFIGURED:
    "O serviço ainda não está completamente configurado.",

  GOOGLE_PERMISSION_DENIED:
    "O Google Cloud não autorizou a operação. Precisamos revisar as permissões do serviço.",

  GOOGLE_OAUTH_FAILED:
    "Não foi possível autenticar o serviço do Google.",

  FIREBASE_CREATE_FAILED:
    "O Firebase não conseguiu criar a conta administrativa.",

  INVALID_EMAIL:
    "O e-mail informado é inválido.",

  INVALID_NAME:
    "Informe um nome válido para o usuário.",

  INVALID_USER_ID:
    "Não foi possível identificar o usuário.",

  INVALID_CONDO_ID:
    "O identificador do condomínio está ausente ou inválido.",

  INVALID_ACTIVE_STATUS:
    "O status informado para esta conta é inválido.",

  CONDO_NOT_FOUND:
    "O condomínio vinculado à sua conta não foi encontrado.",

  CONDO_INACTIVE:
    "Este condomínio está inativo.",

  CONDO_ADMIN_DATA_MISSING:
    "O condomínio precisa ter nome, nome do responsável e e-mail administrativo cadastrados.",

  CPF_ALREADY_EXISTS:
    "Este CPF já está cadastrado no Morada Oficial.",

  TEST_RESIDENT_ALREADY_CREATED:
    "A conta única de Morador Teste já foi criada. Não é possível criar outra.",

  MORADOR_TESTE_PROFILE_PENDING:
    "A conta foi criada no Firebase Authentication, mas o perfil ficou pendente. Use a opção Recuperar conta pendente para concluir sem criar outra.",

  TEST_RESIDENT_ACCOUNT_MISMATCH:
    "O nome ou e-mail informado não corresponde à conta do Firebase que precisa ser recuperada.",

  TEST_RESIDENT_PROFILE_MISMATCH:
    "Os dados informados não correspondem ao perfil de Morador Teste já existente. Por segurança, o perfil não foi alterado.",

  INVALID_MORADOR_TESTE_UID:
    "Não foi possível identificar a conta pendente que será recuperada.",

  INVALID_TEST_RESIDENT_DATA:
    "Confira os dados informados para criar o Morador Teste.",

  ADMIN_ALREADY_CREATED:
    "Este condomínio já possui um acesso administrativo registrado.",

  ADMIN_CONDO_LINK_MISMATCH:
    "O vínculo entre o administrador e o condomínio não corresponde ao cadastro atual.",

  PROFILE_CREATE_FAILED:
    "Não foi possível criar o perfil administrativo no Firestore.",

  PROFILE_NOT_FOUND:
    "O perfil deste usuário não foi encontrado no Firestore.",

  PROFILE_NOT_EDITABLE:
    "Este tipo de perfil não pode ser alterado por esta operação.",

  PROFILE_DELETE_FAILED:
    "Não foi possível concluir a operação no perfil do Firestore.",

  AUTH_DELETE_FAILED:
    "Não foi possível concluir a operação no Firebase Authentication.",

  USER_DELETION_DISABLED:
    "A exclusão de usuários está desativada nesta versão do serviço.",

  USER_ALREADY_DELETED:
    "Esta conta já está excluída.",

  USER_NOT_DELETED:
    "Esta conta não está marcada como excluída.",

  RESTORE_PERIOD_EXPIRED:
    "O prazo de seis meses para restaurar esta conta terminou. O registro permanece preservado no Firebase.",

  USER_RECORD_CHANGED:
    "Os dados deste usuário foram alterados durante a operação. Atualize a lista e tente novamente.",

  USER_INACTIVE:
    "Esta conta está inativa e não pode acessar esta área.",

  ROLLBACK_FAILED:
    "Ocorreu uma falha na operação e não foi possível restaurar os dados anteriores. Verifique o Firebase antes de tentar novamente.",

  FIRESTORE_READ_FAILED:
    "Não foi possível consultar os dados no Firestore.",

  FIRESTORE_UPDATE_FAILED:
    "Não foi possível atualizar os dados no Firestore.",

  FIRESTORE_SYNC_FAILED:
    "Não foi possível sincronizar os dados do usuário.",

  CONDO_ACCESS_UPDATE_FAILED:
    "Não foi possível atualizar os dados de controle do acesso administrativo.",

  AUTH_USER_LOOKUP_FAILED:
    "Não foi possível consultar a conta do usuário no Firebase Authentication.",

  AUTH_USER_NOT_FOUND:
    "A conta correspondente não foi encontrada no Firebase Authentication.",

  AUTH_EMAIL_NOT_FOUND:
    "A conta do usuário não possui um e-mail válido cadastrado.",

  AUTH_PROFILE_UPDATE_FAILED:
    "Não foi possível atualizar os dados da conta no Firebase Authentication.",

  AUTH_ROLLBACK_FAILED:
    "Ocorreu uma falha na sincronização e não foi possível restaurar os dados anteriores.",

  EMAIL_SYNC_REQUIRED:
    "O e-mail do Firebase Authentication está diferente do Firestore. Atualize e sincronize o cadastro antes de enviar a redefinição de senha.",

  PASSWORD_RESET_DISABLED:
    "O envio de redefinição de senha está desabilitado no Firebase.",

  PASSWORD_RESET_SEND_FAILED:
    "Não foi possível enviar o e-mail de redefinição de senha.",

  FIRST_ACCESS_NOT_REQUIRED:
    "Esta conta não possui uma troca de senha pendente.",

  WEAK_PASSWORD:
    "A senha precisa ter pelo menos 8 caracteres.",

  PASSWORD_CHANGE_FAILED:
    "Não foi possível alterar a senha do usuário.",

  PASSWORD_CHANGED_PROFILE_PENDING:
    "A senha foi alterada, mas não foi possível atualizar o perfil do usuário.",

  INVALID_JSON:
    "O serviço recebeu dados inválidos.",

  ORIGIN_NOT_ALLOWED:
    "Esta origem não está autorizada a acessar o serviço.",

  CPF_LOOKUP_FAILED:
    "Não foi possível consultar o CPF no cadastro.",

  CPF_AMBIGUOUS:
    "Existe mais de um cadastro vinculado a este CPF.",

  INVALID_CPF_LOGIN:
    "CPF ou senha inválidos.",

  RATE_LIMITED:
    "Foram realizadas muitas tentativas. Aguarde um pouco antes de tentar novamente.",

  RATE_LIMIT_NOT_CONFIGURED:
    "O controle de tentativas de login ainda não está configurado.",

  RATE_LIMIT_UNAVAILABLE:
    "Não foi possível verificar o limite de tentativas neste momento.",

  INVALID_ID:
    "O identificador informado é inválido.",

  INVALID_PORTER_DATA:
    "Confira o nome, telefone e foto do porteiro. Há algum dado inválido ou muito longo.",

  INVALID_SCHEDULE:
    "A escala informada é inválida. Confira os dias e horários selecionados.",

  INVALID_PHONE:
    "O telefone informado é inválido ou muito longo.",

  INVALID_TIMEZONE:
    "O fuso horário informado não é válido.",

  INVALID_SUBSTITUTION:
    "Confira a data, o plantão, os porteiros e o motivo da substituição.",

  INVALID_NOTICE:
    "Informe um título e uma descrição válidos para o aviso.",

  INVALID_NOTICE_STATUS:
    "O status solicitado para o aviso não é válido.",

  INVALID_SECURITY_STATUS:
    "A situação de segurança selecionada não é válida.",

  PORTER_NOT_FOUND:
    "O porteiro selecionado não foi encontrado ou não está ativo.",

  SHIFT_NOT_FOUND:
    "O horário informado não corresponde à escala cadastrada para esse porteiro e dia.",

  SHIFT_CONFLICT:
    "Esta escala entra em conflito com o horário de outro porteiro ativo.",

  SUBSTITUTION_CONFLICT:
    "Já existe uma substituição ativa para esse plantão.",

  SUBSTITUTION_NOT_FOUND:
    "A substituição de plantão não foi encontrada.",

  SUBSTITUTION_NOT_ACTIVE:
    "Esta substituição já foi cancelada ou não está ativa.",

  NOTICE_NOT_FOUND:
    "O aviso de segurança não foi encontrado.",

  INTERNAL_ERROR:
    "Ocorreu um erro interno no serviço. Tente novamente.",
};

/* ======================================================
   VALIDAR SUPER ADMIN
====================================================== */

function obterUsuarioSuperAdmin() {
  const usuarioAtual = auth.currentUser;

  if (!usuarioAtual) {
    throw new Error(
      "Sua sessão expirou. Entre novamente no Morada Oficial."
    );
  }

  if (usuarioAtual.uid !== SUPER_ADMIN_UID) {
    throw new Error(
      "Somente o Super Admin pode realizar esta operação."
    );
  }

  return usuarioAtual;
}

/* ======================================================
   COMUNICAÇÃO COM O WORKER — SUPER ADMIN
====================================================== */

async function chamarWorker(
  rota,
  dados,
  mensagemConexao
) {
  const usuarioAtual = obterUsuarioSuperAdmin();

  let token;

  try {
    token = await usuarioAtual.getIdToken(true);
  } catch {
    throw new Error(
      "Não foi possível validar sua sessão. Entre novamente no Morada Oficial."
    );
  }

  let resposta;

  try {
    resposta = await fetch(`${API_URL}${rota}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(dados),
    });
  } catch {
    throw new Error(mensagemConexao);
  }

  const resultado = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    const erro = new Error(
      MENSAGENS_ERRO[resultado.error] ||
        "Não foi possível concluir a operação no serviço Morada Oficial."
    );
    erro.code = resultado.error || "";
    erro.uid = resultado.uid || "";
    throw erro;
  }

  return resultado;
}

/* ======================================================
   COMUNICAÇÃO COM O WORKER — USUÁRIO AUTENTICADO

   Não exige o UID do Super Admin.
   A autorização de perfil e condomínio é feita no Worker.
====================================================== */

async function chamarWorkerComSessaoAutenticada(
  rota,
  dados,
  mensagemConexao
) {
  const usuarioAtual = auth.currentUser;

  if (!usuarioAtual) {
    throw new Error(MENSAGENS_ERRO.AUTH_REQUIRED);
  }

  let token;

  try {
    token = await usuarioAtual.getIdToken(true);
  } catch {
    throw new Error(MENSAGENS_ERRO.INVALID_SESSION);
  }

  let resposta;

  try {
    resposta = await fetch(`${API_URL}${rota}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(dados || {}),
    });
  } catch {
    throw new Error(mensagemConexao);
  }

  const resultado = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(
      MENSAGENS_ERRO[resultado.error] ||
        resultado.error ||
        "Não foi possível concluir a consulta no serviço Morada Oficial."
    );
  }

  return resultado;
}

/* ======================================================
   CONSULTAR MORADORES DO CONDOMÍNIO AUTENTICADO

   O condomínio não é enviado pelo navegador.
   O Worker identifica o condomínio pelo perfil autenticado.
====================================================== */

export async function consultarMoradoresDoCondominio() {
  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/moradores",
    {},
    "Não foi possível conectar ao serviço de consulta dos moradores."
  );

  if (
    resultado.ok !== true ||
    !Array.isArray(resultado.moradores)
  ) {
    throw new Error(
      "O serviço não retornou uma lista válida de moradores."
    );
  }

  return {
    condominioId: String(resultado.condominioId || "").trim(),
    moradores: resultado.moradores,
    total: Number.isFinite(Number(resultado.total))
      ? Number(resultado.total)
      : resultado.moradores.length,
  };
}

/* ======================================================
   CONTA — CONSULTAR EQUIPE, GUARITA E SUBSTITUIÇÕES
====================================================== */

export async function consultarContaCondominio() {
  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/conta/consultar",
    {},
    "Não foi possível conectar ao serviço de consulta da Conta."
  );

  if (
    resultado.ok !== true ||
    !Array.isArray(resultado.porteiros) ||
    !Array.isArray(resultado.substituicoes)
  ) {
    throw new Error(
      "O serviço não retornou os dados completos da equipe e da portaria."
    );
  }

  return {
    porteiros: resultado.porteiros,
    telefoneGuarita: String(resultado.telefoneGuarita || ""),
    timezone: String(resultado.timezone || "America/Sao_Paulo"),
    substituicoes: resultado.substituicoes,
  };
}

/* ======================================================
   CONTA — CADASTRAR OU ATUALIZAR PORTEIRO

   Porteiros da escala não recebem conta no Firebase Auth.
====================================================== */

export async function salvarPorteiroCondominio({
  id,
  nome,
  telefone = "",
  fotoUrl = "",
  escalaSemanal = [],
}) {
  const nomeNormalizado = String(nome || "").trim();

  if (!nomeNormalizado) {
    throw new Error("Informe o nome do porteiro.");
  }

  if (!Array.isArray(escalaSemanal)) {
    throw new Error("A escala semanal informada é inválida.");
  }

  const dados = {
    nome: nomeNormalizado,
    telefone: String(telefone || "").trim(),
    fotoUrl: String(fotoUrl || "").trim(),
    escalaSemanal,
  };

  const idNormalizado = String(id || "").trim();

  if (idNormalizado) {
    dados.id = idNormalizado;
  }

  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/conta/porteiro/salvar",
    dados,
    "Não foi possível conectar ao serviço para salvar o porteiro."
  );

  if (resultado.ok !== true || !resultado.porteiro?.id) {
    throw new Error(
      "O serviço não confirmou o cadastro do porteiro."
    );
  }

  return resultado.porteiro;
}

/* ======================================================
   CONTA — INATIVAR PORTEIRO
====================================================== */

export async function inativarPorteiroCondominio({ id }) {
  const idNormalizado = String(id || "").trim();

  if (!idNormalizado) {
    throw new Error("Não foi possível identificar o porteiro.");
  }

  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/conta/porteiro/inativar",
    { id: idNormalizado },
    "Não foi possível conectar ao serviço para inativar o porteiro."
  );

  if (
    resultado.ok !== true ||
    resultado.id !== idNormalizado ||
    resultado.ativo !== false
  ) {
    throw new Error(
      "O serviço não confirmou a inativação do porteiro."
    );
  }

  return {
    id: resultado.id,
    ativo: false,
  };
}

/* ======================================================
   CONTA — SALVAR TELEFONE DA GUARITA
====================================================== */

export async function salvarConfiguracaoPortariaCondominio({
  telefoneGuarita = "",
  timezone = "America/Sao_Paulo",
}) {
  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/conta/guarita/salvar",
    {
      telefoneGuarita: String(telefoneGuarita || "").trim(),
      timezone: String(timezone || "America/Sao_Paulo").trim(),
    },
    "Não foi possível conectar ao serviço para salvar os dados da guarita."
  );

  if (resultado.ok !== true) {
    throw new Error(
      "O serviço não confirmou a atualização dos dados da guarita."
    );
  }

  return {
    telefoneGuarita: String(resultado.telefoneGuarita || ""),
    timezone: String(resultado.timezone || "America/Sao_Paulo"),
    atualizadoEm: resultado.atualizadoEm || "",
  };
}

/* ======================================================
   CONTA — SUBSTITUIR PORTEIRO EM UM PLANTÃO ESPECÍFICO

   A escala original não é alterada. A substituição fica
   registrada somente para a data e o horário enviados.
====================================================== */

export async function substituirPorteiroPlantao({
  data,
  porteiroOriginalId,
  porteiroSubstitutoId,
  inicio,
  fim,
  motivo,
}) {
  const dados = {
    data: String(data || "").trim(),
    porteiroOriginalId: String(porteiroOriginalId || "").trim(),
    porteiroSubstitutoId: String(porteiroSubstitutoId || "").trim(),
    inicio: String(inicio || "").trim(),
    fim: String(fim || "").trim(),
    motivo: String(motivo || "").trim(),
  };

  if (
    !dados.data ||
    !dados.porteiroOriginalId ||
    !dados.porteiroSubstitutoId ||
    !dados.inicio ||
    !dados.fim ||
    !dados.motivo
  ) {
    throw new Error(
      "Preencha a data, os porteiros, o horário e o motivo da substituição."
    );
  }

  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/conta/plantao/substituir",
    dados,
    "Não foi possível conectar ao serviço para registrar a substituição do plantão."
  );

  if (resultado.ok !== true || !resultado.substituicao?.id) {
    throw new Error(
      "O serviço não confirmou a substituição do plantão."
    );
  }

  return resultado.substituicao;
}

/* ======================================================
   CONTA — CANCELAR SUBSTITUIÇÃO DE PLANTÃO
====================================================== */

export async function cancelarSubstituicaoPlantao({ id }) {
  const idNormalizado = String(id || "").trim();

  if (!idNormalizado) {
    throw new Error("Não foi possível identificar a substituição.");
  }

  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/conta/plantao/cancelar",
    { id: idNormalizado },
    "Não foi possível conectar ao serviço para cancelar a substituição."
  );

  if (
    resultado.ok !== true ||
    resultado.id !== idNormalizado ||
    resultado.status !== "cancelada"
  ) {
    throw new Error(
      "O serviço não confirmou o cancelamento da substituição."
    );
  }

  return {
    id: resultado.id,
    status: resultado.status,
  };
}

/* ======================================================
   SEGURANÇA — CONSULTAR SITUAÇÃO, PORTARIA E AVISOS
====================================================== */

export async function consultarSegurancaCondominio() {
  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/seguranca/consultar",
    {},
    "Não foi possível conectar ao serviço de consulta de Segurança."
  );

  if (
    resultado.ok !== true ||
    !Array.isArray(resultado.avisos)
  ) {
    throw new Error(
      "O serviço não retornou os dados completos de Segurança."
    );
  }

  return {
    situacao: String(resultado.situacao || "normal"),
    telefoneGuarita: String(resultado.telefoneGuarita || ""),
    timezone: String(resultado.timezone || "America/Sao_Paulo"),
    porteiroDoDia: resultado.porteiroDoDia || null,
    avisos: resultado.avisos,
  };
}

/* ======================================================
   SEGURANÇA — ATUALIZAR SITUAÇÃO GERAL
====================================================== */

export async function salvarSituacaoSegurancaCondominio({ situacao }) {
  const situacaoNormalizada = String(situacao || "").trim();

  if (
    !["normal", "atencao", "interdicao"].includes(
      situacaoNormalizada
    )
  ) {
    throw new Error("Selecione uma situação de segurança válida.");
  }

  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/seguranca/situacao/salvar",
    { situacao: situacaoNormalizada },
    "Não foi possível conectar ao serviço para atualizar a situação de Segurança."
  );

  if (resultado.ok !== true || resultado.situacao !== situacaoNormalizada) {
    throw new Error(
      "O serviço não confirmou a atualização da situação de Segurança."
    );
  }

  return {
    situacao: resultado.situacao,
    atualizadoEm: resultado.atualizadoEm || "",
  };
}

/* ======================================================
   SEGURANÇA — REGISTRAR AVISO
====================================================== */

export async function salvarAvisoSegurancaCondominio({
  titulo,
  descricao,
  local = "",
  gravidade = "atencao",
}) {
  const dados = {
    titulo: String(titulo || "").trim(),
    descricao: String(descricao || "").trim(),
    local: String(local || "").trim(),
    gravidade: String(gravidade || "atencao").trim(),
  };

  if (!dados.titulo || !dados.descricao) {
    throw new Error("Informe o título e a descrição do aviso.");
  }

  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/seguranca/avisos/salvar",
    dados,
    "Não foi possível conectar ao serviço para registrar o aviso de Segurança."
  );

  if (resultado.ok !== true || !resultado.aviso?.id) {
    throw new Error(
      "O serviço não confirmou o registro do aviso de Segurança."
    );
  }

  return resultado.aviso;
}

/* ======================================================
   SEGURANÇA — RESOLVER OU REABRIR AVISO
====================================================== */

export async function atualizarStatusAvisoSeguranca({
  id,
  status,
}) {
  const idNormalizado = String(id || "").trim();
  const statusNormalizado = String(status || "").trim();

  if (!idNormalizado) {
    throw new Error("Não foi possível identificar o aviso de Segurança.");
  }

  if (!["ativo", "resolvido"].includes(statusNormalizado)) {
    throw new Error("O status solicitado para o aviso não é válido.");
  }

  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/seguranca/avisos/status",
    {
      id: idNormalizado,
      status: statusNormalizado,
    },
    "Não foi possível conectar ao serviço para atualizar o aviso de Segurança."
  );

  if (
    resultado.ok !== true ||
    resultado.aviso?.id !== idNormalizado ||
    resultado.aviso?.status !== statusNormalizado
  ) {
    throw new Error(
      "O serviço não confirmou a atualização do aviso de Segurança."
    );
  }

  return resultado.aviso;
}

/* ======================================================
   CRIAR CONTA ADMINISTRATIVA TEMPORÁRIA
====================================================== */

export async function criarContaAdminTemporaria({
  condominioId,
  email,
  nome,
}) {
  const idNormalizado = String(condominioId || "").trim();

  const emailNormalizado = String(email || "")
    .trim()
    .toLowerCase();

  const nomeNormalizado = String(nome || "").trim();

  if (!idNormalizado) {
    throw new Error(
      "Não foi possível identificar o condomínio para vincular o administrador."
    );
  }

  if (!emailNormalizado) {
    throw new Error(
      "Informe o e-mail do responsável administrativo."
    );
  }

  if (!nomeNormalizado) {
    throw new Error(
      "Informe o nome do responsável administrativo."
    );
  }

  const resultado = await chamarWorker(
    "/admin/create-user",
    {
      condominioId: idNormalizado,
      email: emailNormalizado,
      nome: nomeNormalizado,
    },
    "Não foi possível conectar ao serviço de criação de usuários."
  );

  if (!resultado.uid || !resultado.senhaTemporaria) {
    throw new Error(
      "O serviço respondeu sem confirmar os dados de acesso."
    );
  }

  return {
    uid: resultado.uid,
    email: resultado.email,
    senhaTemporaria: resultado.senhaTemporaria,
    trocaSenhaObrigatoria:
      resultado.trocaSenhaObrigatoria === true,
  };
}

/* ======================================================
   CRIAR MORADOR TESTE
====================================================== */

export async function criarMoradorTeste({
  condominioId,
  nome,
  email,
  cpf,
  telefone,
  bloco,
  apartamento,
  tipoUnidade,
}) {
  const dados = {
    condominioId: String(condominioId || "").trim(),
    nome: String(nome || "").trim(),
    email: String(email || "").trim().toLowerCase(),
    cpf: String(cpf || "").replace(/\D/g, ""),
    telefone: String(telefone || "").trim(),
    bloco: String(bloco || "").trim(),
    apartamento: String(apartamento || "").trim(),
    tipoUnidade: String(tipoUnidade || "").trim(),
  };

  const resultado = await chamarWorker(
    "/admin/morador-teste/criar",
    dados,
    "Não foi possível conectar ao serviço de criação do Morador Teste."
  );

  if (!resultado.uid || !resultado.senhaTemporaria) {
    throw new Error(
      "O serviço respondeu sem confirmar os dados de acesso do Morador Teste."
    );
  }

  return {
    uid: resultado.uid,
    email: resultado.email,
    senhaTemporaria: resultado.senhaTemporaria,
    trocaSenhaObrigatoria:
      resultado.trocaSenhaObrigatoria === true,
  };
}

/* ======================================================
   RECUPERAR MORADOR TESTE JÁ CRIADO NO AUTHENTICATION
====================================================== */

export async function recuperarMoradorTeste({
  uid,
  condominioId,
  nome,
  email,
  cpf,
  telefone,
  bloco,
  apartamento,
  tipoUnidade,
}) {
  const dados = {
    uid: String(uid || "").trim(),
    condominioId: String(condominioId || "").trim(),
    nome: String(nome || "").trim(),
    email: String(email || "").trim().toLowerCase(),
    cpf: String(cpf || "").replace(/\D/g, ""),
    telefone: String(telefone || "").trim(),
    bloco: String(bloco || "").trim(),
    apartamento: String(apartamento || "").trim(),
    tipoUnidade: String(tipoUnidade || "").trim(),
  };

  if (!dados.uid) {
    throw new Error(MENSAGENS_ERRO.INVALID_MORADOR_TESTE_UID);
  }

  const resultado = await chamarWorker(
    "/admin/morador-teste/recuperar",
    dados,
    "Não foi possível conectar ao serviço de recuperação do Morador Teste."
  );

  if (!resultado.uid || !resultado.senhaTemporaria) {
    throw new Error(
      "O serviço respondeu sem confirmar os dados de acesso do Morador Teste."
    );
  }

  return {
    uid: resultado.uid,
    email: resultado.email,
    senhaTemporaria: resultado.senhaTemporaria,
    trocaSenhaObrigatoria:
      resultado.trocaSenhaObrigatoria === true,
  };
}

/* ======================================================
   ATUALIZAR USUÁRIO EXISTENTE
====================================================== */

export async function atualizarUsuarioAdministrativo({
  uid,
  email,
  nome,
  telefone,
  ativo,
}) {
  const uidNormalizado = String(uid || "").trim();

  const emailNormalizado = String(email || "")
    .trim()
    .toLowerCase();

  const nomeNormalizado = String(nome || "").trim();

  if (!uidNormalizado) {
    throw new Error(
      "Não foi possível identificar o usuário que será atualizado."
    );
  }

  if (!emailNormalizado) {
    throw new Error("Informe o e-mail do usuário.");
  }

  if (!nomeNormalizado) {
    throw new Error("Informe o nome do usuário.");
  }

  const dados = {
    uid: uidNormalizado,
    email: emailNormalizado,
    nome: nomeNormalizado,
  };

  if (typeof telefone === "string") {
    dados.telefone = telefone.trim();
  }

  if (typeof ativo === "boolean") {
    dados.ativo = ativo;
  }

  const resultado = await chamarWorker(
    "/admin/update-user",
    dados,
    "Não foi possível conectar ao serviço de atualização de usuários."
  );

  if (!resultado.uid || !resultado.email) {
    throw new Error(
      "O serviço não confirmou a atualização do cadastro."
    );
  }

  return {
    uid: resultado.uid,
    email: resultado.email,
    nome: resultado.nome,
    perfil: resultado.perfil,
    telefone: resultado.telefone,
    ativo: resultado.ativo,
  };
}

/* ======================================================
   ALTERAR STATUS DE USUÁRIO
====================================================== */

async function alterarStatusUsuarioAdministrativo({
  uid,
  ativo,
}) {
  const uidNormalizado = String(uid || "").trim();

  if (!uidNormalizado) {
    throw new Error(
      "Não foi possível identificar o usuário."
    );
  }

  if (typeof ativo !== "boolean") {
    throw new Error(
      "Não foi possível identificar o novo status da conta."
    );
  }

  const rota = ativo
    ? "/admin/reactivate-user"
    : "/admin/deactivate-user";

  const resultado = await chamarWorker(
    rota,
    {
      uid: uidNormalizado,
    },
    "Não foi possível conectar ao serviço de gerenciamento de usuários."
  );

  if (
    resultado.uid !== uidNormalizado ||
    resultado.ativo !== ativo
  ) {
    throw new Error(
      "O serviço não confirmou a alteração do status da conta."
    );
  }

  return {
    uid: resultado.uid,
    ativo: resultado.ativo,
    perfil: resultado.perfil,
    inativado: resultado.inativado === true,
    reativado: resultado.reativado === true,
  };
}

/* ======================================================
   INATIVAR USUÁRIO
   Preserva o cadastro e o histórico.
====================================================== */

export async function inativarUsuarioAdministrativo({ uid }) {
  return alterarStatusUsuarioAdministrativo({
    uid,
    ativo: false,
  });
}

/* ======================================================
   REATIVAR USUÁRIO
   Recupera o mesmo cadastro e UID.
====================================================== */

export async function reativarUsuarioAdministrativo({ uid }) {
  return alterarStatusUsuarioAdministrativo({
    uid,
    ativo: true,
  });
}

/* ======================================================
   EXCLUIR USUÁRIO LOGICAMENTE
   Não apaga a conta do Authentication.
   Não apaga o documento do Firestore.
   Preserva os dados e registra auditoria.
====================================================== */

export async function excluirUsuarioAdministrativo({
  uid,
  motivo = "",
}) {
  const uidNormalizado = String(uid || "").trim();

  if (!uidNormalizado) {
    throw new Error(
      "Não foi possível identificar o usuário que será excluído."
    );
  }

  const motivoNormalizado = String(motivo || "").trim();

  const resultado = await chamarWorker(
    "/admin/delete-user",
    {
      uid: uidNormalizado,
      motivo: motivoNormalizado,
    },
    "Não foi possível conectar ao serviço de exclusão de usuários."
  );

  if (
    resultado.uid !== uidNormalizado ||
    resultado.excluido !== true
  ) {
    throw new Error(
      "O serviço não confirmou a exclusão lógica desta conta."
    );
  }

  return {
    uid: resultado.uid,
    excluido: true,
    excluidoEm: resultado.excluidoEm,
    restaurarAte: resultado.restaurarAte,
    perfil: resultado.perfil,
  };
}

/* ======================================================
   RESTAURAR USUÁRIO
   Restaura o mesmo UID e cadastro original.
   Permitido somente dentro do prazo de seis meses.
====================================================== */

export async function restaurarUsuarioAdministrativo({
  uid,
}) {
  const uidNormalizado = String(uid || "").trim();

  if (!uidNormalizado) {
    throw new Error(
      "Não foi possível identificar o usuário que será restaurado."
    );
  }

  const resultado = await chamarWorker(
    "/admin/restore-user",
    {
      uid: uidNormalizado,
    },
    "Não foi possível conectar ao serviço de restauração de usuários."
  );

  if (
    resultado.uid !== uidNormalizado ||
    resultado.restaurado !== true
  ) {
    throw new Error(
      "O serviço não confirmou a restauração desta conta."
    );
  }

  return {
    uid: resultado.uid,
    restaurado: true,
    ativo: resultado.ativo === true,
    perfil: resultado.perfil,
  };
}

/* ======================================================
   ENVIAR REDEFINIÇÃO DE SENHA
====================================================== */

export async function enviarRedefinicaoSenha({ uid }) {
  const uidNormalizado = String(uid || "").trim();

  if (!uidNormalizado) {
    throw new Error(
      "Não foi possível identificar o usuário para redefinir a senha."
    );
  }

  const resultado = await chamarWorker(
    "/admin/send-password-reset",
    {
      uid: uidNormalizado,
    },
    "Não foi possível conectar ao serviço de redefinição de senha."
  );

  if (!resultado.enviado || !resultado.email) {
    throw new Error(
      "O serviço não confirmou o envio do e-mail de redefinição."
    );
  }

  return {
    uid: resultado.uid,
    email: resultado.email,
    enviado: true,
  };
}

/* ======================================================
   RESERVAS — CONSULTAR E REGISTRAR
====================================================== */

export async function consultarReservasCondominio() {
  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/reservas/consultar",
    {},
    "Não foi possível conectar ao serviço de consulta de Reservas."
  );

  if (
    resultado.ok !== true ||
    !Array.isArray(resultado.reservas) ||
    !Array.isArray(resultado.areasComuns)
  ) {
    throw new Error(
      "O serviço não retornou os dados completos de Reservas."
    );
  }

  return {
    reservas: resultado.reservas,
    areasComuns: resultado.areasComuns,
    vagasVisitantes: Number(resultado.vagasVisitantes || 0),
  };
}

export async function salvarReservaCondominio({
  tipo,
  espaco,
  responsavel,
  unidade,
  data,
  horaInicio,
  horaFim,
  observacoes = "",
}) {
  const dados = {
    tipo: String(tipo || "").trim(),
    espaco: String(espaco || "").trim(),
    responsavel: String(responsavel || "").trim(),
    unidade: String(unidade || "").trim(),
    data: String(data || "").trim(),
    horaInicio: String(horaInicio || "").trim(),
    horaFim: String(horaFim || "").trim(),
    observacoes: String(observacoes || "").trim(),
  };

  if (
    !["area", "vaga"].includes(dados.tipo) ||
    !dados.espaco ||
    !dados.responsavel ||
    !dados.unidade ||
    !dados.data ||
    !dados.horaInicio ||
    !dados.horaFim ||
    dados.horaFim <= dados.horaInicio
  ) {
    throw new Error("Confira os dados obrigatórios da reserva.");
  }

  let resultado;

  try {
    resultado = await chamarWorkerComSessaoAutenticada(
      "/admin/reservas/salvar",
      dados,
      "Não foi possível conectar ao serviço para salvar a reserva."
    );
  } catch (erro) {
    const mensagens = {
      INVALID_RESERVATION: "Confira os dados obrigatórios da reserva.",
      INVALID_RESERVATION_SPACE: "O espaço ou a vaga não está cadastrado neste condomínio.",
      RESERVATION_CONFLICT: "Já existe uma reserva para esse espaço ou vaga nesse dia e horário.",
    };

    throw new Error(mensagens[erro.message] || erro.message);
  }

  if (resultado.ok !== true || !resultado.reserva?.id) {
    throw new Error(
      "O serviço não confirmou o registro da reserva."
    );
  }

  return resultado.reserva;
}


/* ======================================================
   COMUNICADOS — CONSULTA, PUBLICAÇÃO E ANEXOS
====================================================== */

const ERROS_COMUNICADOS = {
  INVALID_COMMUNICATION:
    "Confira os dados obrigatórios do comunicado.",
  COMMUNICATION_NOT_FOUND:
    "O comunicado não foi encontrado.",
  COMMUNICATION_EXPIRED:
    "Este comunicado já expirou.",
  ATTACHMENT_SIZE_LIMIT:
    "Cada anexo deve ter no máximo 10 MB.",
  ATTACHMENT_TYPE_NOT_ALLOWED:
    "Este tipo de arquivo não é permitido.",
  ATTACHMENT_CONTENT_INVALID:
    "O conteúdo do arquivo não corresponde ao formato informado.",
  ATTACHMENT_COUNT_LIMIT:
    "O comunicado já atingiu o limite de 5 anexos.",
  ATTACHMENT_NOT_FOUND:
    "O anexo não foi encontrado.",
  R2_NOT_CONFIGURED:
    "O armazenamento de anexos ainda não está configurado.",
};

function obterErroComunicados(resultado) {
  const codigo = resultado?.error || "INTERNAL_ERROR";

  return (
    MENSAGENS_ERRO[codigo] ||
    ERROS_COMUNICADOS[codigo] ||
    codigo ||
    "Não foi possível concluir a operação de Comunicados."
  );
}

async function chamarWorkerComArquivo(
  rota,
  formulario,
  mensagemConexao
) {
  const usuarioAtual = auth.currentUser;

  if (!usuarioAtual) {
    throw new Error(MENSAGENS_ERRO.AUTH_REQUIRED);
  }

  let token;

  try {
    token = await usuarioAtual.getIdToken(true);
  } catch {
    throw new Error(MENSAGENS_ERRO.INVALID_SESSION);
  }

  let resposta;

  try {
    resposta = await fetch(`${API_URL}${rota}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formulario,
    });
  } catch {
    throw new Error(mensagemConexao);
  }

  const resultado = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(obterErroComunicados(resultado));
  }

  return resultado;
}

async function baixarArquivoWorker(
  rota,
  dados,
  mensagemConexao
) {
  const usuarioAtual = auth.currentUser;

  if (!usuarioAtual) {
    throw new Error(MENSAGENS_ERRO.AUTH_REQUIRED);
  }

  let token;

  try {
    token = await usuarioAtual.getIdToken(true);
  } catch {
    throw new Error(MENSAGENS_ERRO.INVALID_SESSION);
  }

  let resposta;

  try {
    resposta = await fetch(`${API_URL}${rota}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(dados),
    });
  } catch {
    throw new Error(mensagemConexao);
  }

  if (!resposta.ok) {
    const resultado = await resposta.json().catch(() => ({}));
    throw new Error(obterErroComunicados(resultado));
  }

  return resposta.blob();
}

export async function consultarComunicadosAdmin() {
  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/comunicados/consultar",
    {},
    "Não foi possível conectar ao serviço de Comunicados."
  );

  if (
    resultado.ok !== true ||
    !Array.isArray(resultado.comunicados)
  ) {
    throw new Error(
      "O serviço não retornou uma lista válida de comunicados."
    );
  }

  return resultado.comunicados;
}

export async function consultarComunicadosMorador() {
  const resultado = await chamarWorkerComSessaoAutenticada(
    "/morador/comunicados/consultar",
    {},
    "Não foi possível carregar os comunicados do condomínio."
  );

  if (
    resultado.ok !== true ||
    !Array.isArray(resultado.comunicados)
  ) {
    throw new Error(
      "O serviço não retornou uma lista válida de comunicados."
    );
  }

  return resultado.comunicados;
}

export async function salvarComunicado(dados) {
  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/comunicados/salvar",
    dados,
    "Não foi possível conectar ao serviço para salvar o comunicado."
  );

  if (
    resultado.ok !== true ||
    !resultado.comunicado?.id
  ) {
    throw new Error(
      "O serviço não confirmou o salvamento do comunicado."
    );
  }

  return resultado.comunicado;
}

export async function enviarAnexoComunicado({
  comunicadoId,
  arquivo,
}) {
  if (!comunicadoId || !arquivo) {
    throw new Error("Selecione um comunicado e um arquivo válido.");
  }

  const formulario = new FormData();

  formulario.append("comunicadoId", String(comunicadoId));
  formulario.append("arquivo", arquivo, arquivo.name);

  const resultado = await chamarWorkerComArquivo(
    "/admin/comunicados/anexo/upload",
    formulario,
    "Não foi possível conectar ao serviço para enviar o anexo."
  );

  if (
    resultado.ok !== true ||
    !resultado.anexo?.id
  ) {
    throw new Error(
      "O serviço não confirmou o envio do anexo."
    );
  }

  return resultado.anexo;
}

export async function fixarComunicado({
  id,
  fixado,
}) {
  if (!id) {
    throw new Error("Não foi possível identificar o comunicado.");
  }

  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/comunicados/fixar",
    {
      id: String(id),
      fixado: fixado === true,
    },
    "Não foi possível conectar ao serviço para atualizar o comunicado."
  );

  if (resultado.ok !== true) {
    throw new Error(obterErroComunicados(resultado));
  }

  return {
    id: resultado.id,
    fixado: resultado.fixado === true,
  };
}

export async function excluirComunicado({
  id,
}) {
  if (!id) {
    throw new Error("Não foi possível identificar o comunicado.");
  }

  const resultado = await chamarWorkerComSessaoAutenticada(
    "/admin/comunicados/excluir",
    { id: String(id) },
    "Não foi possível conectar ao serviço para excluir o comunicado."
  );

  if (resultado.ok !== true) {
    throw new Error(obterErroComunicados(resultado));
  }

  return resultado;
}

export async function baixarAnexoComunicado({
  comunicadoId,
  anexoId,
  morador = false,
}) {
  if (!comunicadoId || !anexoId) {
    throw new Error("Não foi possível identificar o anexo.");
  }

  const rota = morador
    ? "/morador/comunicados/anexo/baixar"
    : "/admin/comunicados/anexo/baixar";

  return baixarArquivoWorker(
    rota,
    {
      comunicadoId: String(comunicadoId),
      anexoId: String(anexoId),
    },
    "Não foi possível conectar ao serviço para baixar o anexo."
  );
}
