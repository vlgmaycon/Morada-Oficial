
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  collection,
  doc,
  getDocs,
  query,
  where,
  limit,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import {
  Search,
  Users,
  UserCheck,
  UserX,
  Trash2,
  RotateCcw,
  Eye,
  Pencil,
  KeyRound,
  SlidersHorizontal,
  Home,
  Loader2,
  RefreshCw,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { db } from "@/auth/firebase";

import {
  atualizarUsuarioAdministrativo,
  criarMoradorTeste,
  recuperarMoradorTeste,
  enviarRedefinicaoSenha,
  excluirUsuarioAdministrativo,
  restaurarUsuarioAdministrativo,
} from "@/auth/moradaApi";

import { listarCondominios } from "../services/condominioService";

/* ======================================================
   FORMATAÇÃO E VALIDAÇÃO
====================================================== */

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

function cpfValido(valor = "") {
  const cpf = somenteNumeros(valor);

  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) {
    return false;
  }

  let soma = 0;

  for (let i = 0; i < 9; i++) {
    soma += Number(cpf[i]) * (10 - i);
  }

  let digito = (soma * 10) % 11;

  if (digito === 10) {
    digito = 0;
  }

  if (digito !== Number(cpf[9])) {
    return false;
  }

  soma = 0;

  for (let i = 0; i < 10; i++) {
    soma += Number(cpf[i]) * (11 - i);
  }

  digito = (soma * 10) % 11;

  if (digito === 10) {
    digito = 0;
  }

  return digito === Number(cpf[10]);
}

function formatarTelefone(valor = "") {
  const numeros = somenteNumeros(valor).slice(0, 11);

  if (!numeros) return "";

  if (numeros.length <= 2) {
    return `(${numeros}`;
  }

  if (numeros.length <= 7) {
    return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
  }

  return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
}

/* ======================================================
   NORMALIZAÇÃO DOS CADASTROS
====================================================== */

function obterNome(usuario) {
  return usuario?.nome || usuario?.name || "Morador sem nome";
}

function normalizarPerfil(usuario) {
  return String(
    usuario?.perfil || usuario?.role || ""
  )
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function usuarioEhMorador(usuario) {
  const perfil = normalizarPerfil(usuario);

  return (
    perfil === "morador" ||
    perfil === "residente"
  );
}

function normalizarStatus(valor = "") {
  return String(valor)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/* ======================================================
   IDENTIFICAÇÃO DE CONTAS EXCLUÍDAS
====================================================== */

function usuarioEstaExcluido(usuario) {
  const status = normalizarStatus(usuario?.status);

  return (
    usuario?.deleted === true ||
    usuario?.excluido === true ||
    [
      "excluido",
      "excluida",
      "deleted",
      "apagado",
      "apagada",
    ].includes(status)
  );
}

/* ======================================================
   DATAS E PRAZO DE RESTAURAÇÃO
====================================================== */

function converterData(valor) {
  if (!valor) return null;

  if (typeof valor.toDate === "function") {
    return valor.toDate();
  }

  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? null : valor;
  }

  const data = new Date(valor);

  return Number.isNaN(data.getTime()) ? null : data;
}

/*
  Mantém o mesmo cálculo de seis meses utilizado no Worker.

  O ajuste evita transbordamento de datas em meses menores.
  Exemplo: somar seis meses a 31 de agosto resulta no
  último dia de fevereiro, e não em uma data de março.
*/

function somarMesesUTC(data, meses) {
  const resultado = new Date(data.getTime());
  const diaOriginal = resultado.getUTCDate();

  resultado.setUTCDate(1);
  resultado.setUTCMonth(resultado.getUTCMonth() + meses);

  const ultimoDia = new Date(
    Date.UTC(
      resultado.getUTCFullYear(),
      resultado.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  resultado.setUTCDate(
    Math.min(diaOriginal, ultimoDia)
  );

  return resultado;
}

function obterDataLimiteExclusao(usuario) {
  const dataLimite = converterData(usuario?.deletedUntil);

  if (dataLimite) {
    return dataLimite;
  }

  const dataExclusao = converterData(usuario?.deletedAt);

  if (!dataExclusao) {
    return null;
  }

  return somarMesesUTC(dataExclusao, 6);
}

function exclusaoDentroDoPrazo(usuario) {
  if (!usuarioEstaExcluido(usuario)) {
    return false;
  }

  const limite = obterDataLimiteExclusao(usuario);

  return Boolean(
    limite && limite.getTime() > Date.now()
  );
}

function formatarData(valor) {
  const data = converterData(valor);

  if (!data) {
    return "Não informada";
  }

  return data.toLocaleDateString("pt-BR");
}

function obterDiasRestantes(usuario) {
  const limite = obterDataLimiteExclusao(usuario);

  if (!limite) {
    return 0;
  }

  return Math.max(
    0,
    Math.ceil(
      (limite.getTime() - Date.now()) / 86400000
    )
  );
}

/* ======================================================
   IDENTIFICAÇÃO DE CONTAS ATIVAS E INATIVAS
====================================================== */

function usuarioEstaAtivo(usuario) {
  if (usuarioEstaExcluido(usuario)) {
    return false;
  }

  const status = normalizarStatus(usuario?.status);

  const statusInativos = [
    "inativo",
    "inactive",
    "bloqueado",
    "blocked",
    "desativado",
    "arquivado",
    "archived",
    "suspenso",
    "suspended",
  ];

  return (
    usuario?.ativo !== false &&
    usuario?.active !== false &&
    usuario?.ativo !== "false" &&
    usuario?.active !== "false" &&
    usuario?.ativo !== 0 &&
    usuario?.active !== 0 &&
    !statusInativos.includes(status)
  );
}

/* ======================================================
   MENSAGENS DE ERRO
====================================================== */

function obterMensagemErro(error) {
  if (error?.code === "permission-denied") {
    return (
      "O Firebase não autorizou a consulta ou alteração. " +
      "Precisamos verificar as regras de segurança do Firestore."
    );
  }

  if (error?.code === "auth/invalid-email") {
    return "O e-mail cadastrado para este morador é inválido.";
  }

  if (error?.code === "auth/network-request-failed") {
    return "Não foi possível conectar ao Firebase. Verifique sua internet.";
  }

  return (
    error?.message ||
    "Não foi possível concluir a operação."
  );
}

/* ======================================================
   COMPONENTE PRINCIPAL
====================================================== */

export default function MinhaAreaMorador() {
  const [moradores, setMoradores] = useState([]);

  const [pesquisa, setPesquisa] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("Todos");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [enviandoSenha, setEnviandoSenha] = useState("");

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [moradorVisualizado, setMoradorVisualizado] = useState(null);
  const [moradorEditando, setMoradorEditando] = useState(null);

  const [formulario, setFormulario] = useState({
    nome: "",
    cpf: "",
    telefone: "",
    bloco: "",
    apartamento: "",
    tipoUnidade: "",
    ativo: true,
  });

  const [modalMoradorTesteAberto, setModalMoradorTesteAberto] = useState(false);
  const [condominiosAtivosTeste, setCondominiosAtivosTeste] = useState([]);
  const [carregandoCondominiosTeste, setCarregandoCondominiosTeste] = useState(false);
  const [criandoMoradorTeste, setCriandoMoradorTeste] = useState(false);
  const [erroMoradorTeste, setErroMoradorTeste] = useState("");
  const [resultadoMoradorTeste, setResultadoMoradorTeste] = useState(null);
  const [uidMoradorTestePendente, setUidMoradorTestePendente] = useState(
    "ReMIkTZj6bQUje5mRlhifCSBw3p1"
  );

  const [formularioMoradorTeste, setFormularioMoradorTeste] = useState({
    condominioId: "",
    nome: "",
    cpf: "",
    email: "",
    telefone: "",
    bloco: "",
    apartamento: "",
    tipoUnidade: "Apartamento",
  });

  /* ======================================================
     CARREGAR MORADORES
  ====================================================== */

  const carregarMoradores = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const usuariosRef = collection(db, "usuarios");

      const consultas = await Promise.all([
        getDocs(
          query(
            usuariosRef,
            where("role", "==", "morador")
          )
        ),

        getDocs(
          query(
            usuariosRef,
            where("role", "==", "Morador")
          )
        ),

        getDocs(
          query(
            usuariosRef,
            where("perfil", "==", "morador")
          )
        ),

        getDocs(
          query(
            usuariosRef,
            where("perfil", "==", "Morador")
          )
        ),

        getDocs(
          query(
            usuariosRef,
            where("role", "==", "residente")
          )
        ),

        getDocs(
          query(
            usuariosRef,
            where("perfil", "==", "residente")
          )
        ),

        getDocs(
          query(
            usuariosRef,
            where("role", "==", "Residente")
          )
        ),

        getDocs(
          query(
            usuariosRef,
            where("perfil", "==", "Residente")
          )
        ),
      ]);

      const documentosUnicos = new Map();

      consultas.forEach((resultado) => {
        resultado.docs.forEach((documento) => {
          documentosUnicos.set(
            documento.id,
            documento
          );
        });
      });

      const lista = Array.from(
        documentosUnicos.values()
      )
        .map((documento) => {
          const dados = documento.data();

          return {
            id: documento.id,
            ...dados,

            nome: obterNome(dados),

            cpf: formatarCPF(dados.cpf || ""),

            email: dados.email || "",

            telefone:
              dados.telefone ||
              dados.phone ||
              "",

            condominio:
              dados.condominio_nome ||
              dados.condominioNome ||
              "Condomínio não identificado",

            bloco: dados.bloco || "",

            apartamento:
              dados.apartamento ||
              dados.unidade?.apartamento ||
              dados.unidade?.numero ||
              "",

            tipoUnidade:
              dados.tipoUnidade ||
              dados.tipo_unidade ||
              "",

            excluido: usuarioEstaExcluido(dados),

            deletedAt: dados.deletedAt || null,

            deletedUntil: dados.deletedUntil || null,

            deletedByUid: dados.deletedByUid || "",

            deletedReason: dados.deletedReason || "",

            ativo: usuarioEstaAtivo(dados),
          };
        })
        .filter((morador) => usuarioEhMorador(morador));

      lista.sort((a, b) =>
        a.nome.localeCompare(
          b.nome,
          "pt-BR"
        )
      );

      setMoradores(lista);

      return true;
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao carregar moradores:",
        error
      );

      setErro(obterMensagemErro(error));
      setMoradores([]);

      return false;
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarMoradores();
  }, [carregarMoradores]);

  /* ======================================================
     INDICADORES E FILTROS
  ====================================================== */

  const moradoresNaoExcluidos = useMemo(
    () =>
      moradores.filter(
        (morador) => !morador.excluido
      ),
    [moradores]
  );

  const moradoresExcluidos = useMemo(
    () =>
      moradores.filter((morador) =>
        exclusaoDentroDoPrazo(morador)
      ),
    [moradores]
  );

  const filtrados = useMemo(() => {
    const termo = pesquisa.trim().toLowerCase();

    let base = moradoresNaoExcluidos;

    if (filtroStatus === "Ativo") {
      base = moradoresNaoExcluidos.filter(
        (morador) => morador.ativo
      );
    } else if (filtroStatus === "Inativo") {
      base = moradoresNaoExcluidos.filter(
        (morador) => !morador.ativo
      );
    } else if (filtroStatus === "Excluido") {
      base = moradoresExcluidos;
    }

    return base.filter((morador) => {
      return [
        morador.nome,
        morador.cpf,
        morador.email,
        morador.telefone,
        morador.condominio,
        morador.bloco,
        morador.apartamento,
        morador.tipoUnidade,
      ].some((valor) =>
        String(valor || "")
          .toLowerCase()
          .includes(termo)
      );
    });
  }, [
    moradoresNaoExcluidos,
    moradoresExcluidos,
    pesquisa,
    filtroStatus,
  ]);

  const total = moradoresNaoExcluidos.length;

  const ativos = moradoresNaoExcluidos.filter(
    (morador) => morador.ativo
  ).length;

  const inativos = moradoresNaoExcluidos.filter(
    (morador) => !morador.ativo
  ).length;

  const excluidos = moradoresExcluidos.length;

  const moradorTesteExistente = moradores.some(
    (morador) =>
      morador.contaTeste === true ||
      morador.tipoConta === "morador_teste"
  );

  const indicadores = [
    {
      titulo: "Total de moradores",
      valor: total,
      icon: Users,
      filtro: "Todos",
    },
    {
      titulo: "Contas ativas",
      valor: ativos,
      icon: UserCheck,
      filtro: "Ativo",
    },
    {
      titulo: "Contas inativas",
      valor: inativos,
      icon: UserX,
      filtro: "Inativo",
    },
    {
      titulo: "Contas excluídas",
      valor: excluidos,
      icon: Trash2,
      filtro: "Excluido",
    },
  ];

  /* ======================================================
     VISUALIZAR E EDITAR
  ====================================================== */

  function visualizarMorador(morador) {
    setErro("");
    setMoradorVisualizado(morador);
  }

  function editarMorador(morador) {
    if (morador?.excluido) {
      setErro(
        "Contas excluídas não podem ser editadas. Restaure a conta primeiro."
      );
      return;
    }

    setErro("");
    setSucesso("");

    setFormulario({
      nome: morador.nome || "",
      cpf: morador.cpf || "",
      telefone: formatarTelefone(morador.telefone || ""),
      bloco: morador.bloco || "",
      apartamento: morador.apartamento || "",
      tipoUnidade: morador.tipoUnidade || "",
      ativo: morador.ativo,
    });

    setMoradorEditando(morador);
  }

  function alterarCampo(campo, valor) {
    let valorFinal = valor;

    if (campo === "cpf") {
      valorFinal = formatarCPF(valor);
    }

    if (campo === "telefone") {
      valorFinal = formatarTelefone(valor);
    }

    setFormulario((atual) => ({
      ...atual,
      [campo]: valorFinal,
    }));
  }

  /* ======================================================
     VERIFICAR CPF DUPLICADO
  ====================================================== */

  async function verificarCPFExistente(
    cpfNumerico,
    cpfFormatado,
    idAtual
  ) {
    const usuariosRef = collection(db, "usuarios");

    const consultas = await Promise.all([
      getDocs(
        query(
          usuariosRef,
          where("cpf_normalizado", "==", cpfNumerico),
          limit(5)
        )
      ),

      getDocs(
        query(
          usuariosRef,
          where("cpf", "==", cpfFormatado),
          limit(5)
        )
      ),

      getDocs(
        query(
          usuariosRef,
          where("cpf", "==", cpfNumerico),
          limit(5)
        )
      ),
    ]);

    for (const resultado of consultas) {
      const duplicado = resultado.docs.some(
        (documento) => documento.id !== idAtual
      );

      if (duplicado) {
        return true;
      }
    }

    return false;
  }

  /* ======================================================
     SALVAR ALTERAÇÕES
  ====================================================== */

  async function salvarAlteracoes(evento) {
    evento.preventDefault();

    if (!moradorEditando || salvando) {
      return;
    }

    if (moradorEditando.excluido) {
      setErro(
        "Não é possível editar uma conta excluída. Restaure-a primeiro."
      );
      return;
    }

    const nome = String(
      formulario.nome || ""
    ).trim();

    const cpfNumerico = somenteNumeros(
      formulario.cpf
    );

    const cpfFormatado = formatarCPF(
      cpfNumerico
    );

    const telefone = formatarTelefone(
      formulario.telefone
    );

    const bloco = String(
      formulario.bloco || ""
    ).trim();

    const apartamento = String(
      formulario.apartamento || ""
    ).trim();

    const tipoUnidade = String(
      formulario.tipoUnidade || ""
    ).trim();

    const ativo = formulario.ativo === true;

    const email = String(
      moradorEditando.email || ""
    )
      .trim()
      .toLowerCase();

    if (!nome) {
      setErro("Informe o nome do morador.");
      return;
    }

    if (cpfNumerico.length !== 11 || !cpfValido(cpfNumerico)) {
      setErro("Informe um CPF válido.");
      return;
    }

    if (!moradorEditando.id) {
      setErro("Não foi possível identificar este morador.");
      return;
    }

    const statusFoiAlterado =
      ativo !== moradorEditando.ativo;

    if (statusFoiAlterado && !email) {
      setErro(
        "Este morador não possui e-mail cadastrado. Não é possível alterar o acesso de autenticação sem identificar a conta."
      );
      return;
    }

    setSalvando(true);
    setErro("");
    setSucesso("");

    try {
      const cpfAtual = somenteNumeros(
        moradorEditando.cpf
      );

      if (cpfNumerico !== cpfAtual) {
        const cpfDuplicado =
          await verificarCPFExistente(
            cpfNumerico,
            cpfFormatado,
            moradorEditando.id
          );

        if (cpfDuplicado) {
          throw new Error(
            "Este CPF já está vinculado a outro cadastro."
          );
        }
      }

      const usuarioRef = doc(
        db,
        "usuarios",
        moradorEditando.id
      );

      if (email) {
        await atualizarUsuarioAdministrativo({
          uid: moradorEditando.id,
          nome,
          email,
          telefone,
          ativo,
        });

        await updateDoc(usuarioRef, {
          cpf: cpfFormatado,
          cpf_normalizado: cpfNumerico,
          bloco,
          apartamento,
          tipoUnidade,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(usuarioRef, {
          nome,
          name: nome,

          cpf: cpfFormatado,
          cpf_normalizado: cpfNumerico,

          telefone,
          phone: telefone,

          bloco,
          apartamento,
          tipoUnidade,

          updatedAt: serverTimestamp(),
        });
      }

      setMoradores((atuais) =>
        atuais.map((morador) =>
          morador.id === moradorEditando.id
            ? {
                ...morador,
                nome,
                cpf: cpfFormatado,
                telefone,
                bloco,
                apartamento,
                tipoUnidade,
                ativo,
              }
            : morador
        )
      );

      setMoradorEditando(null);

      setSucesso(
        statusFoiAlterado
          ? ativo
            ? "Morador reativado com sucesso. O cadastro original foi preservado."
            : "Morador inativado com sucesso. O acesso foi bloqueado e o cadastro foi preservado."
          : "Dados do morador atualizados com sucesso."
      );
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao salvar morador:",
        error
      );

      setErro(obterMensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  /* ======================================================
     RECUPERAR SENHA
  ====================================================== */

  async function redefinirSenha(morador) {
    if (morador?.excluido) {
      setErro(
        "Não é possível recuperar a senha de uma conta excluída. Restaure-a primeiro."
      );
      return;
    }

    if (!morador?.id) {
      setErro(
        "Não foi possível identificar este morador."
      );
      return;
    }

    setEnviandoSenha(morador.id);
    setErro("");
    setSucesso("");

    try {
      const resultado = await enviarRedefinicaoSenha({
        uid: morador.id,
      });

      setSucesso(
        `Enviamos um link de recuperação de senha para ${resultado.email}.`
      );
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao enviar recuperação de senha:",
        error
      );

      setErro(obterMensagemErro(error));
    } finally {
      setEnviandoSenha("");
    }
  }

  /* ======================================================
     EXCLUIR MORADOR LOGICAMENTE
     Preserva Authentication, Firestore e auditoria.
  ====================================================== */

  async function excluirMorador(morador) {
    if (!morador?.id || morador.excluido) {
      return;
    }

    const confirmou = window.confirm(
      `Deseja realmente excluir a conta de ${morador.nome}?\n\n` +
      "A conta perderá o acesso, mas os dados serão preservados no Firebase. " +
      "Será possível restaurá-la durante 6 meses."
    );

    if (!confirmou) {
      return;
    }

    setErro("");
    setSucesso("");
    setSalvando(true);

    try {
      await excluirUsuarioAdministrativo({
        uid: morador.id,
      });

      setMoradorVisualizado(null);

      const listaAtualizada = await carregarMoradores();

      setFiltroStatus("Excluido");

      if (listaAtualizada) {
        setSucesso(
          `A conta de ${morador.nome} foi excluída. Os dados foram preservados e poderão ser restaurados durante 6 meses.`
        );
      } else {
        setSucesso(
          `A exclusão da conta de ${morador.nome} foi concluída. Não foi possível atualizar a lista automaticamente; utilize o botão de atualizar para consultar os dados.`
        );
      }
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao excluir morador:",
        error
      );

      setErro(obterMensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  /* ======================================================
     RESTAURAR MORADOR
     Recupera o mesmo cadastro e UID.
  ====================================================== */

  async function restaurarMorador(morador) {
    if (!morador?.id || !morador.excluido) {
      return;
    }

    if (!exclusaoDentroDoPrazo(morador)) {
      setErro(
        "O prazo de restauração desta conta terminou. O registro permanece preservado no Firebase."
      );
      return;
    }

    const confirmou = window.confirm(
      `Deseja restaurar a conta de ${morador.nome}?\n\n` +
      "A conta voltará ao estado que possuía antes da exclusão."
    );

    if (!confirmou) {
      return;
    }

    setErro("");
    setSucesso("");
    setSalvando(true);

    try {
      const resultado = await restaurarUsuarioAdministrativo({
        uid: morador.id,
      });

      const listaAtualizada = await carregarMoradores();

      setMoradorVisualizado(null);

      setFiltroStatus(
        resultado?.ativo === false
          ? "Inativo"
          : "Ativo"
      );

      if (listaAtualizada) {
        setSucesso(
          resultado?.ativo === false
            ? `A conta de ${morador.nome} foi restaurada e permaneceu inativa, conforme o estado anterior à exclusão.`
            : `A conta de ${morador.nome} foi restaurada com sucesso.`
        );
      } else {
        setSucesso(
          `A restauração da conta de ${morador.nome} foi concluída. Não foi possível atualizar a lista automaticamente; utilize o botão de atualizar para consultar os dados.`
        );
      }
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao restaurar morador:",
        error
      );

      setErro(obterMensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  /* ======================================================
     FECHAR MODAIS E EXIBIR UNIDADE
  ====================================================== */

  async function abrirModalMoradorTeste() {
    if (moradorTesteExistente) return;

    setMoradorVisualizado(null);
    setMoradorEditando(null);
    setErro("");
    setSucesso("");
    setErroMoradorTeste("");
    setResultadoMoradorTeste(null);

    setFormularioMoradorTeste({
      condominioId: "",
      nome: "",
      cpf: "",
      email: "",
      telefone: "",
      bloco: "",
      apartamento: "",
      tipoUnidade: "Apartamento",
    });

    setModalMoradorTesteAberto(true);
    setCarregandoCondominiosTeste(true);

    try {
      const lista = await listarCondominios();

      const ativos = lista.filter((condominio) =>
        condominio.ativo !== false &&
        condominio.arquivado !== true &&
        String(condominio.status || "").toLowerCase() !== "inativo"
      );

      setCondominiosAtivosTeste(ativos);

      setFormularioMoradorTeste((atual) => ({
        ...atual,
        condominioId: ativos[0]?.id || "",
      }));

      if (ativos.length === 0) {
        setErroMoradorTeste(
          "Não existem condomínios ativos disponíveis para vincular o Morador Teste."
        );
      }
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao consultar condomínios para o Morador Teste:",
        error
      );
      setErroMoradorTeste(obterMensagemErro(error));
    } finally {
      setCarregandoCondominiosTeste(false);
    }
  }

  function alterarCampoMoradorTeste(campo, valor) {
    let valorFinal = valor;

    if (campo === "cpf") {
      valorFinal = formatarCPF(valor);
    }

    if (campo === "telefone") {
      valorFinal = formatarTelefone(valor);
    }

    setFormularioMoradorTeste((atual) => ({
      ...atual,
      [campo]: valorFinal,
    }));
  }

  async function salvarMoradorTeste(evento, recuperar = false) {
    evento.preventDefault();

    if (criandoMoradorTeste) return;

    const cpfNumerico = somenteNumeros(
      formularioMoradorTeste.cpf
    );

    if (!formularioMoradorTeste.condominioId) {
      setErroMoradorTeste("Selecione o condomínio do Morador Teste.");
      return;
    }

    if (!cpfValido(cpfNumerico)) {
      setErroMoradorTeste("Informe um CPF válido.");
      return;
    }

    if (!formularioMoradorTeste.tipoUnidade) {
      setErroMoradorTeste("Selecione o tipo de unidade.");
      return;
    }

    setCriandoMoradorTeste(true);
    setErroMoradorTeste("");

    try {
      const dadosMoradorTeste = {
        condominioId: formularioMoradorTeste.condominioId,
        nome: formularioMoradorTeste.nome,
        email: formularioMoradorTeste.email,
        cpf: cpfNumerico,
        telefone: formularioMoradorTeste.telefone,
        bloco: formularioMoradorTeste.bloco,
        apartamento: formularioMoradorTeste.apartamento,
        tipoUnidade: formularioMoradorTeste.tipoUnidade,
      };

      const resultado = recuperar
        ? await recuperarMoradorTeste({
            uid: uidMoradorTestePendente,
            ...dadosMoradorTeste,
          })
        : await criarMoradorTeste(dadosMoradorTeste);

      setResultadoMoradorTeste(resultado);
      setUidMoradorTestePendente("");

      setSucesso(
        recuperar
          ? "A conta única de Morador Teste foi recuperada com sucesso."
          : "A conta única de Morador Teste foi criada com sucesso."
      );

      await carregarMoradores();
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao criar Morador Teste:",
        error
      );

      if (error?.uid) {
        setUidMoradorTestePendente(error.uid);
      }

      setErroMoradorTeste(obterMensagemErro(error));
    } finally {
      setCriandoMoradorTeste(false);
    }
  }

  function fecharModalMoradorTeste() {
    if (criandoMoradorTeste) return;

    setModalMoradorTesteAberto(false);
    setErroMoradorTeste("");
  }

  function fecharModais() {
    if (salvando) {
      return;
    }

    setMoradorVisualizado(null);
    setMoradorEditando(null);
    setErro("");
  }

  function obterUnidade(morador) {
    const partes = [];

    if (morador.bloco) {
      partes.push(`Bloco ${morador.bloco}`);
    }

    if (morador.apartamento) {
      partes.push(`Unidade ${morador.apartamento}`);
    }

    return partes.length > 0
      ? partes.join(", ")
      : "Não informada";
  }

  /* ======================================================
     INTERFACE
  ====================================================== */

  return (
    <main className="space-y-6">

      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#6F9272]/15 p-3">
              <Users
                className="h-7 w-7 text-[#6F9272]"
                strokeWidth={1.8}
              />
            </div>

            <div>
              <h1 className="text-2xl font-semibold text-white">
                Moradores
              </h1>

              <p className="mt-1 text-sm text-white/70">
                Gerencie os cadastros e acessos dos moradores.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={abrirModalMoradorTeste}
              disabled={carregando || moradorTesteExistente}
              title={
                moradorTesteExistente
                  ? "A conta única de Morador Teste já foi criada"
                  : "Criar a conta especial de Morador Teste"
              }
              className="
                inline-flex h-10 items-center justify-center gap-2
                rounded-xl bg-[#6F9272] px-3
                text-sm font-semibold text-white
                transition hover:bg-[#5C7D60]
                disabled:cursor-not-allowed disabled:opacity-50
              "
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">
                {moradorTesteExistente
                  ? "Morador Teste criado"
                  : "Criar Morador Teste"}
              </span>
              <span className="sm:hidden">Teste</span>
            </button>

            <button
              type="button"
              onClick={carregarMoradores}
              disabled={carregando}
              title="Atualizar lista"
              className="
                flex h-10 w-10 shrink-0 items-center justify-center
                rounded-xl border border-white/15
                bg-white/[0.06] text-white/75
                transition hover:bg-white/10 hover:text-white
                disabled:opacity-50
              "
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  carregando ? "animate-spin" : ""
                }`}
              />
            </button>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#6F9272]/25 bg-[#6F9272]/10 p-4">
          <Home className="mt-0.5 h-5 w-5 shrink-0 text-[#9BC5A0]" />

          <p className="text-sm leading-6 text-white/75">
            Os moradores cadastrados na plataforma aparecerão
            automaticamente nesta listagem, vinculados aos seus
            respectivos condomínios e unidades. Você poderá
            consultar e corrigir os dados quando necessário. As
            contas excluídas ficam disponíveis para restauração
            durante 6 meses; depois desse prazo, deixam de aparecer
            nesta área, mas o registro permanece preservado no Firebase.
          </p>
        </div>
      </header>

      {erro && !moradorEditando && (
        <div className="flex items-start gap-3 rounded-xl border border-red-300/20 bg-red-400/10 p-4 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {sucesso && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-300/20 bg-emerald-400/10 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{sucesso}</span>
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {indicadores.map((item) => {
          const Icon = item.icon;
          const selecionado = filtroStatus === item.filtro;

          return (
            <button
              key={item.titulo}
              type="button"
              onClick={() => setFiltroStatus(item.filtro)}
              className={`rounded-2xl border p-5 text-left shadow-[0_12px_35px_rgba(0,0,0,0.06)] backdrop-blur-xl transition ${
                selecionado
                  ? "border-[#9BC5A0]/60 bg-[#6F9272]/20"
                  : "border-white/15 bg-white/[0.08] hover:bg-white/[0.12]"
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-white/70">
                    {item.titulo}
                  </p>

                  <p className="mt-3 text-3xl font-semibold text-white">
                    {carregando ? "--" : item.valor}
                  </p>
                </div>

                <div className="rounded-xl bg-[#6F9272]/20 p-3">
                  <Icon
                    className="h-6 w-6 text-[#9BC5A0]"
                    strokeWidth={1.8}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </section>

      <section
        className="
          overflow-hidden
          rounded-2xl
          border border-white/15
          bg-white/[0.08]
          shadow-[0_12px_35px_rgba(0,0,0,0.06)]
          backdrop-blur-xl
        "
      >
        <div className="flex flex-col gap-4 border-b border-white/10 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Cadastro de moradores
            </h2>

            <p className="mt-1 text-sm text-white/65">
              Localize moradores e consulte suas unidades.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50"
              />

              <input
                type="search"
                value={pesquisa}
                onChange={(event) =>
                  setPesquisa(event.target.value)
                }
                placeholder="Buscar morador..."
                className="
                  w-full rounded-xl
                  border border-white/15
                  bg-white/[0.06]
                  py-2.5 pl-10 pr-4
                  text-sm text-white
                  outline-none
                  placeholder:text-white/45
                  focus:border-[#6F9272]
                  sm:w-64
                "
              />
            </div>

            <div className="relative">
              <SlidersHorizontal
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60"
              />

              <select
                value={filtroStatus}
                onChange={(event) =>
                  setFiltroStatus(event.target.value)
                }
                className="
                  w-full appearance-none rounded-xl
                  border border-white/15
                  bg-[#24342D]
                  py-2.5 pl-10 pr-8
                  text-sm text-white
                  outline-none
                  focus:border-[#6F9272]
                "
              >
                <option value="Todos">Todos os status</option>
                <option value="Ativo">Ativos</option>
                <option value="Inativo">Inativos</option>
                <option value="Excluido">
                  Excluídos (até 6 meses)
                </option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left">
            <thead className="bg-white/[0.04]">
              <tr className="text-xs uppercase tracking-wider text-white/60">
                <th className="px-5 py-4 font-medium">
                  Morador
                </th>

                <th className="px-5 py-4 font-medium">
                  Telefone
                </th>

                <th className="px-5 py-4 font-medium">
                  Condomínio
                </th>

                <th className="px-5 py-4 font-medium">
                  Unidade
                </th>

                <th className="px-5 py-4 font-medium">
                  Status
                </th>

                <th className="px-5 py-4 text-right font-medium">
                  Ações
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/10">
              {!carregando &&
                filtrados.map((morador) => (
                  <tr
                    key={morador.id}
                    className="transition-colors hover:bg-white/[0.04]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6F9272]/20">
                          <Users className="h-5 w-5 text-[#9BC5A0]" />
                        </div>

                        <div>
                          <p className="font-medium text-white">
                            {morador.nome}
                          </p>

                          <p className="mt-1 text-sm text-white/60">
                            CPF: {morador.cpf || "Não informado"}
                          </p>

                          <p className="mt-1 text-sm text-white/60">
                            {morador.email || "Sem e-mail cadastrado"}
                          </p>

                          {morador.excluido && (
                            <p className="mt-1 text-xs text-amber-200/80">
                              Excluído em {formatarData(morador.deletedAt)} ·
                              restauração até{" "}
                              {formatarData(
                                obterDataLimiteExclusao(morador)
                              )}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-white/75">
                      {morador.telefone || "Não informado"}
                    </td>

                    <td className="px-5 py-4 text-sm text-white/75">
                      {morador.condominio}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-sm text-white/75">
                        <Home className="h-4 w-4 text-white/50" />

                        <span>
                          {obterUnidade(morador)}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`
                          inline-flex rounded-full px-3 py-1
                          text-xs font-medium
                          ${
                            morador.excluido
                              ? "bg-amber-400/15 text-amber-200"
                              : morador.ativo
                                ? "bg-emerald-400/15 text-emerald-300"
                                : "bg-red-400/15 text-red-300"
                          }
                        `}
                      >
                        {morador.excluido
                          ? "Excluído"
                          : morador.ativo
                            ? "Ativo"
                            : "Inativo"}
                      </span>

                      {morador.excluido && (
                        <p className="mt-1 text-xs text-white/50">
                          {obterDiasRestantes(morador)} dia(s) para restaurar
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          title="Visualizar morador"
                          onClick={() =>
                            visualizarMorador(morador)
                          }
                          className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        {morador.excluido ? (
                          <button
                            type="button"
                            title="Restaurar conta"
                            disabled={
                              salvando ||
                              !exclusaoDentroDoPrazo(morador)
                            }
                            onClick={() =>
                              restaurarMorador(morador)
                            }
                            className="rounded-lg p-2 text-emerald-200 transition hover:bg-emerald-400/10 hover:text-emerald-100 disabled:opacity-40"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              title="Editar morador"
                              onClick={() =>
                                editarMorador(morador)
                              }
                              className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              title="Enviar recuperação de senha"
                              disabled={
                                enviandoSenha === morador.id
                              }
                              onClick={() =>
                                redefinirSenha(morador)
                              }
                              className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                            >
                              {enviandoSenha === morador.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <KeyRound className="h-4 w-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              title="Excluir morador"
                              disabled={salvando}
                              onClick={() =>
                                excluirMorador(morador)
                              }
                              className="rounded-lg p-2 text-red-200/80 transition hover:bg-red-400/10 hover:text-red-200 disabled:opacity-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

              {carregando && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center"
                  >
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#9BC5A0]" />

                    <p className="mt-3 text-sm text-white/65">
                      Carregando moradores...
                    </p>
                  </td>
                </tr>
              )}

              {!carregando && filtrados.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center"
                  >
                    <Users className="mx-auto h-8 w-8 text-white/40" />

                    <p className="mt-3 font-medium text-white">
                      Nenhum morador encontrado
                    </p>

                    <p className="mx-auto mt-1 max-w-md text-sm text-white/55">
                      Quando os moradores forem cadastrados na
                      plataforma e vinculados aos condomínios,
                      aparecerão automaticamente nesta listagem.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className="border-t border-white/10 px-5 py-4">
          <p className="text-sm text-white/60">
            {carregando
              ? "Consultando cadastros..."
              : filtroStatus === "Excluido"
                ? `${filtrados.length} de ${excluidos} conta(s) excluída(s) dentro do prazo de restauração`
                : `${filtrados.length} de ${total} morador(es) ativos/inativos exibidos`}
          </p>
        </footer>
      </section>

      {/* ==================================================
          MODAL DE VISUALIZAÇÃO
      ================================================== */}

      {moradorVisualizado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm">
          <section className="my-auto w-full max-w-lg rounded-2xl border border-white/15 bg-[#26382F] p-6 shadow-2xl">

            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Dados do morador
                </h2>

                <p className="mt-1 text-sm text-white/60">
                  Informações da conta cadastrada.
                </p>
              </div>

              <button
                type="button"
                onClick={fecharModais}
                className="rounded-lg p-2 text-white/65 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <p className="text-xs text-white/55">
                  Nome completo
                </p>

                <p className="mt-1 font-medium text-white">
                  {moradorVisualizado.nome}
                </p>
              </div>

              <div>
                <p className="text-xs text-white/55">
                  CPF
                </p>

                <p className="mt-1 text-white">
                  {moradorVisualizado.cpf || "Não informado"}
                </p>
              </div>

              <div>
                <p className="text-xs text-white/55">
                  E-mail
                </p>

                <p className="mt-1 break-all text-white">
                  {moradorVisualizado.email || "Não informado"}
                </p>
              </div>

              <div>
                <p className="text-xs text-white/55">
                  Telefone
                </p>

                <p className="mt-1 text-white">
                  {moradorVisualizado.telefone || "Não informado"}
                </p>
              </div>

              <div>
                <p className="text-xs text-white/55">
                  Condomínio
                </p>

                <p className="mt-1 text-white">
                  {moradorVisualizado.condominio}
                </p>
              </div>

              <div>
                <p className="text-xs text-white/55">
                  Unidade
                </p>

                <p className="mt-1 text-white">
                  {obterUnidade(moradorVisualizado)}
                </p>
              </div>

              <div>
                <p className="text-xs text-white/55">
                  Tipo de unidade
                </p>

                <p className="mt-1 text-white">
                  {moradorVisualizado.tipoUnidade || "Não informado"}
                </p>
              </div>

              <div>
                <p className="text-xs text-white/55">
                  Status
                </p>

                <p
                  className={`mt-1 font-medium ${
                    moradorVisualizado.excluido
                      ? "text-amber-200"
                      : moradorVisualizado.ativo
                        ? "text-emerald-300"
                        : "text-red-300"
                  }`}
                >
                  {moradorVisualizado.excluido
                    ? "Excluído"
                    : moradorVisualizado.ativo
                      ? "Ativo"
                      : "Inativo"}
                </p>
              </div>

              {moradorVisualizado.excluido && (
                <div className="space-y-3 rounded-xl border border-amber-200/15 bg-amber-300/[0.06] p-4">
                  <div>
                    <p className="text-xs text-white/55">
                      Data da exclusão
                    </p>

                    <p className="mt-1 text-white">
                      {formatarData(moradorVisualizado.deletedAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-white/55">
                      Prazo para restauração
                    </p>

                    <p className="mt-1 text-white">
                      Até{" "}
                      {formatarData(
                        obterDataLimiteExclusao(moradorVisualizado)
                      )}{" "}
                      ({obterDiasRestantes(moradorVisualizado)} dia(s) restantes)
                    </p>
                  </div>

                  {moradorVisualizado.deletedReason && (
                    <div>
                      <p className="text-xs text-white/55">
                        Motivo informado
                      </p>

                      <p className="mt-1 text-white">
                        {moradorVisualizado.deletedReason}
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      restaurarMorador(moradorVisualizado)
                    }
                    disabled={
                      salvando ||
                      !exclusaoDentroDoPrazo(moradorVisualizado)
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6F9272] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#5C7D60] disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Restaurar conta
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={fecharModais}
              disabled={salvando}
              className="mt-7 w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
            >
              Fechar
            </button>

          </section>
        </div>
      )}

      {/* ==================================================
          MODAL DE EDIÇÃO
      ================================================== */}

      {moradorEditando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm">
          <section className="my-auto w-full max-w-lg rounded-2xl border border-white/15 bg-[#26382F] p-6 shadow-2xl">

            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Editar morador
                </h2>

                <p className="mt-1 text-sm text-white/60">
                  Atualize os dados cadastrais e da unidade.
                </p>
              </div>

              <button
                type="button"
                onClick={fecharModais}
                disabled={salvando}
                className="rounded-lg p-2 text-white/65 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={salvarAlteracoes}
              className="mt-6 space-y-4"
            >

              <div>
                <label className="mb-2 block text-sm font-medium text-white">
                  Nome completo
                </label>

                <input
                  type="text"
                  value={formulario.nome}
                  onChange={(event) =>
                    alterarCampo("nome", event.target.value)
                  }
                  required
                  disabled={salvando}
                  className="
                    w-full rounded-xl
                    border border-white/15
                    bg-white/[0.08]
                    px-4 py-3
                    text-sm text-white
                    outline-none
                    focus:border-[#6F9272]
                  "
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-white">
                  CPF
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  value={formulario.cpf}
                  onChange={(event) =>
                    alterarCampo("cpf", event.target.value)
                  }
                  required
                  disabled={salvando}
                  maxLength={14}
                  placeholder="000.000.000-00"
                  className="
                    w-full rounded-xl
                    border border-white/15
                    bg-white/[0.08]
                    px-4 py-3
                    text-sm text-white
                    outline-none
                    focus:border-[#6F9272]
                  "
                />

                <p className="mt-1 text-xs text-white/50">
                  O CPF também é usado para localizar o cadastro no login.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-white">
                  E-mail de acesso
                </label>

                <input
                  type="email"
                  value={moradorEditando.email || ""}
                  readOnly
                  className="
                    w-full rounded-xl
                    border border-white/10
                    bg-white/[0.04]
                    px-4 py-3
                    text-sm text-white/55
                    outline-none
                    cursor-not-allowed
                  "
                />

                <p className="mt-1 text-xs text-white/50">
                  A troca do e-mail precisa ser feita pelo serviço
                  seguro de autenticação.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-white">
                  Telefone
                </label>

                <input
                  type="tel"
                  value={formulario.telefone}
                  onChange={(event) =>
                    alterarCampo("telefone", event.target.value)
                  }
                  disabled={salvando}
                  placeholder="(00) 00000-0000"
                  className="
                    w-full rounded-xl
                    border border-white/15
                    bg-white/[0.08]
                    px-4 py-3
                    text-sm text-white
                    outline-none
                    focus:border-[#6F9272]
                  "
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-white">
                  Bloco
                </label>

                <input
                  type="text"
                  value={formulario.bloco}
                  onChange={(event) =>
                    alterarCampo("bloco", event.target.value)
                  }
                  disabled={salvando}
                  placeholder="Ex.: A"
                  className="
                    w-full rounded-xl
                    border border-white/15
                    bg-white/[0.08]
                    px-4 py-3
                    text-sm text-white
                    outline-none
                    focus:border-[#6F9272]
                  "
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-white">
                  Apartamento / unidade
                </label>

                <input
                  type="text"
                  value={formulario.apartamento}
                  onChange={(event) =>
                    alterarCampo("apartamento", event.target.value)
                  }
                  disabled={salvando}
                  placeholder="Ex.: 205"
                  className="
                    w-full rounded-xl
                    border border-white/15
                    bg-white/[0.08]
                    px-4 py-3
                    text-sm text-white
                    outline-none
                    focus:border-[#6F9272]
                  "
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-white">
                  Tipo de unidade
                </label>

                <select
                  value={formulario.tipoUnidade}
                  onChange={(event) =>
                    alterarCampo("tipoUnidade", event.target.value)
                  }
                  disabled={salvando}
                  className="
                    w-full rounded-xl
                    border border-white/15
                    bg-[#24342D]
                    px-4 py-3
                    text-sm text-white
                    outline-none
                    focus:border-[#6F9272]
                  "
                >
                  <option value="">Não informado</option>
                  <option value="Apartamento">Apartamento</option>
                  <option value="Casa">Casa</option>
                  <option value="Cobertura">Cobertura</option>
                  <option value="Sala">Sala</option>
                  <option value="Outro">Outro</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-white">
                  Condomínio
                </label>

                <input
                  type="text"
                  value={moradorEditando.condominio || ""}
                  readOnly
                  className="
                    w-full rounded-xl
                    border border-white/10
                    bg-white/[0.04]
                    px-4 py-3
                    text-sm text-white/55
                    outline-none
                    cursor-not-allowed
                  "
                />
              </div>

              <label className="flex items-center justify-between gap-4 rounded-xl border border-white/15 bg-white/[0.06] p-4">
                <div>
                  <p className="text-sm font-medium text-white">
                    Conta ativa
                  </p>

                  <p className="mt-1 text-xs text-white/55">
                    Permite ou bloqueia o acesso deste morador.
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={formulario.ativo}
                  onChange={(event) =>
                    alterarCampo("ativo", event.target.checked)
                  }
                  disabled={salvando}
                  className="h-5 w-5 accent-[#6F9272]"
                />
              </label>

              {erro && (
                <div className="flex items-start gap-2 rounded-xl border border-red-300/20 bg-red-400/10 p-3 text-sm text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{erro}</span>
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={fecharModais}
                  disabled={salvando}
                  className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={salvando}
                  className="
                    inline-flex items-center justify-center gap-2
                    rounded-xl bg-[#6F9272]
                    px-5 py-3
                    text-sm font-semibold text-white
                    transition hover:bg-[#5C7D60]
                    disabled:cursor-not-allowed disabled:opacity-60
                  "
                >
                  {salvando ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    "Salvar alterações"
                  )}
                </button>
              </div>

            </form>
          </section>
        </div>
      )}

      {/* ==================================================
          MODAL EXCLUSIVO DE CRIAÇÃO DO MORADOR TESTE
      ================================================== */}

      {modalMoradorTesteAberto && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
          <section className="my-auto w-full max-w-2xl rounded-2xl border border-white/15 bg-[#26382F] p-6 shadow-2xl">

            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Criar Morador Teste
                </h2>

                <p className="mt-1 text-sm leading-6 text-white/60">
                  Crie uma conta especial vinculada ao condomínio escolhido
                  para testar a área do morador.
                </p>
              </div>

              <button
                type="button"
                onClick={fecharModalMoradorTeste}
                disabled={criandoMoradorTeste}
                className="rounded-lg p-2 text-white/65 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                title="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 rounded-xl border border-[#6F9272]/25 bg-[#6F9272]/10 p-4">
              <p className="text-sm leading-6 text-white/75">
                Esta é uma exceção exclusiva do Super Admin. Ela não altera
                nem substitui o processo oficial de cadastro dos moradores.
                Só será permitida uma conta de Morador Teste. Se uma tentativa
                anterior criou a conta no Firebase, mas não concluiu o perfil,
                use a opção "Recuperar conta pendente" para terminar o cadastro
                sem criar outro usuário.
              </p>
            </div>

            {erroMoradorTeste && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-300/20 bg-red-400/10 p-3 text-sm text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{erroMoradorTeste}</span>
              </div>
            )}

            {resultadoMoradorTeste ? (
              <div className="mt-6 space-y-4">
                <div className="rounded-xl border border-emerald-300/20 bg-emerald-400/10 p-4">
                  <div className="flex items-center gap-2 text-emerald-200">
                    <CheckCircle2 className="h-5 w-5" />
                    <h3 className="font-semibold">
                      Conta de Morador Teste pronta para uso
                    </h3>
                  </div>

                  <p className="mt-2 text-sm leading-6 text-white/70">
                    Guarde os dados abaixo. A senha temporária será exibida
                    somente nesta confirmação e não poderá ser consultada
                    novamente por esta tela.
                  </p>
                </div>

                <div className="space-y-3 rounded-xl border border-white/15 bg-white/[0.05] p-4">
                  <div>
                    <p className="text-xs text-white/50">UID da conta</p>
                    <p className="mt-1 break-all text-sm text-white select-all">
                      {resultadoMoradorTeste.uid}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-white/50">E-mail de acesso</p>
                    <p className="mt-1 break-all text-sm text-white select-all">
                      {resultadoMoradorTeste.email}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-white/50">Senha temporária</p>
                    <p className="mt-1 break-all rounded-lg bg-black/20 p-3 font-mono text-base text-emerald-200 select-all">
                      {resultadoMoradorTeste.senhaTemporaria}
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-5 text-white/55">
                  No primeiro acesso, o morador deverá definir uma nova senha.
                  Copie e guarde a senha temporária em local seguro.
                </p>

                <button
                  type="button"
                  onClick={fecharModalMoradorTeste}
                  className="w-full rounded-xl bg-[#6F9272] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#5C7D60]"
                >
                  Concluir
                </button>
              </div>
            ) : (
              <form
                onSubmit={salvarMoradorTeste}
                className="mt-6 space-y-4"
              >
                <div>
                  <label className="mb-2 block text-sm font-medium text-white">
                    Condomínio
                  </label>

                  <select
                    value={formularioMoradorTeste.condominioId}
                    onChange={(evento) =>
                      alterarCampoMoradorTeste(
                        "condominioId",
                        evento.target.value
                      )
                    }
                    required
                    disabled={
                      criandoMoradorTeste ||
                      carregandoCondominiosTeste ||
                      condominiosAtivosTeste.length === 0
                    }
                    className="
                      w-full rounded-xl
                      border border-white/15
                      bg-[#24342D]
                      px-4 py-3
                      text-sm text-white
                      outline-none
                      focus:border-[#6F9272]
                      disabled:opacity-60
                    "
                  >
                    <option value="">
                      {carregandoCondominiosTeste
                        ? "Carregando condomínios..."
                        : "Selecione um condomínio"}
                    </option>

                    {condominiosAtivosTeste.map((condominio) => (
                      <option key={condominio.id} value={condominio.id}>
                        {condominio.nome ||
                          condominio.nomeCondominio ||
                          condominio.id}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-white">
                      Nome completo
                    </label>

                    <input
                      type="text"
                      value={formularioMoradorTeste.nome}
                      onChange={(evento) =>
                        alterarCampoMoradorTeste("nome", evento.target.value)
                      }
                      required
                      disabled={criandoMoradorTeste}
                      autoComplete="name"
                      className="
                        w-full rounded-xl border border-white/15
                        bg-white/[0.08] px-4 py-3
                        text-sm text-white outline-none
                        focus:border-[#6F9272]
                      "
                      placeholder="Nome do morador de teste"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-white">
                      CPF
                    </label>

                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={14}
                      value={formularioMoradorTeste.cpf}
                      onChange={(evento) =>
                        alterarCampoMoradorTeste("cpf", evento.target.value)
                      }
                      required
                      disabled={criandoMoradorTeste}
                      placeholder="000.000.000-00"
                      className="
                        w-full rounded-xl border border-white/15
                        bg-white/[0.08] px-4 py-3
                        text-sm text-white outline-none
                        focus:border-[#6F9272]
                      "
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-white">
                      Telefone
                    </label>

                    <input
                      type="tel"
                      value={formularioMoradorTeste.telefone}
                      onChange={(evento) =>
                        alterarCampoMoradorTeste("telefone", evento.target.value)
                      }
                      required
                      disabled={criandoMoradorTeste}
                      placeholder="(00) 00000-0000"
                      className="
                        w-full rounded-xl border border-white/15
                        bg-white/[0.08] px-4 py-3
                        text-sm text-white outline-none
                        focus:border-[#6F9272]
                      "
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-white">
                      E-mail de acesso
                    </label>

                    <input
                      type="email"
                      value={formularioMoradorTeste.email}
                      onChange={(evento) =>
                        alterarCampoMoradorTeste("email", evento.target.value)
                      }
                      required
                      disabled={criandoMoradorTeste}
                      autoComplete="email"
                      placeholder="morador@exemplo.com"
                      className="
                        w-full rounded-xl border border-white/15
                        bg-white/[0.08] px-4 py-3
                        text-sm text-white outline-none
                        focus:border-[#6F9272]
                      "
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-white">
                      Bloco
                    </label>

                    <input
                      type="text"
                      value={formularioMoradorTeste.bloco}
                      onChange={(evento) =>
                        alterarCampoMoradorTeste("bloco", evento.target.value)
                      }
                      required
                      disabled={criandoMoradorTeste}
                      placeholder="Ex.: A"
                      className="
                        w-full rounded-xl border border-white/15
                        bg-white/[0.08] px-4 py-3
                        text-sm text-white outline-none
                        focus:border-[#6F9272]
                      "
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-white">
                      Apartamento / Unidade
                    </label>

                    <input
                      type="text"
                      value={formularioMoradorTeste.apartamento}
                      onChange={(evento) =>
                        alterarCampoMoradorTeste(
                          "apartamento",
                          evento.target.value
                        )
                      }
                      required
                      disabled={criandoMoradorTeste}
                      placeholder="Ex.: 205"
                      className="
                        w-full rounded-xl border border-white/15
                        bg-white/[0.08] px-4 py-3
                        text-sm text-white outline-none
                        focus:border-[#6F9272]
                      "
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-white">
                      Tipo de unidade
                    </label>

                    <select
                      value={formularioMoradorTeste.tipoUnidade}
                      onChange={(evento) =>
                        alterarCampoMoradorTeste(
                          "tipoUnidade",
                          evento.target.value
                        )
                      }
                      required
                      disabled={criandoMoradorTeste}
                      className="
                        w-full rounded-xl border border-white/15
                        bg-[#24342D] px-4 py-3
                        text-sm text-white outline-none
                        focus:border-[#6F9272]
                      "
                    >
                      <option value="Apartamento">Apartamento</option>
                      <option value="Casa">Casa</option>
                      <option value="Cobertura">Cobertura</option>
                      <option value="Sala">Sala</option>
                      <option value="Outro">Outro</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={fecharModalMoradorTeste}
                    disabled={criandoMoradorTeste}
                    className="
                      rounded-xl border border-white/15
                      bg-white/10 px-5 py-3
                      text-sm font-semibold text-white
                      transition hover:bg-white/15
                      disabled:opacity-50
                    "
                  >
                    Cancelar
                  </button>

                  {uidMoradorTestePendente && (
                    <button
                      type="button"
                      onClick={(evento) =>
                        salvarMoradorTeste(evento, true)
                      }
                      disabled={
                        criandoMoradorTeste ||
                        carregandoCondominiosTeste ||
                        condominiosAtivosTeste.length === 0
                      }
                      className="
                        rounded-xl border border-[#6F9272]/50
                        bg-[#6F9272]/15 px-5 py-3
                        text-sm font-semibold text-white
                        transition hover:bg-[#6F9272]/25
                        disabled:cursor-not-allowed disabled:opacity-60
                      "
                    >
                      Recuperar conta pendente
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={
                      criandoMoradorTeste ||
                      carregandoCondominiosTeste ||
                      condominiosAtivosTeste.length === 0
                    }
                    className="
                      inline-flex items-center justify-center gap-2
                      rounded-xl bg-[#6F9272]
                      px-5 py-3
                      text-sm font-semibold text-white
                      transition hover:bg-[#5C7D60]
                      disabled:cursor-not-allowed disabled:opacity-60
                    "
                  >
                    {criandoMoradorTeste ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Criando conta...
                      </>
                    ) : (
                      "Criar Morador Teste"
                    )}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}

    </main>
  );
}
