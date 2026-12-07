import { useEffect, useMemo, useRef, useState } from "react";

import {
  Archive,
  Building2,
  Car,
  Check,
  ChevronDown,
  CircleAlert,
  CheckCircle2,
  PauseCircle,
  Trash2,
  ClipboardPlus,
  Copy,
  Home,
  KeyRound,
  LockKeyhole,
  Mail,
  MapPin,
  Pencil,
  Phone,
  RotateCcw,
  Search,
  UsersRound,
  X,
  LoaderCircle,
} from "lucide-react";

import { auth } from "@/auth/firebase";

import {
  criarContaAdminTemporaria,
  atualizarUsuarioAdministrativo,
  enviarRedefinicaoSenha,
} from "@/auth/moradaApi";

import CondominioForm from "../components/CondominioForm";

import {
  listarCondominios,
  criarCondominio,
  editarCondominio,
  arquivarCondominio,
  reativarCondominio,
} from "../services/condominioService";

import {
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";

const CARD_CLARO =
  "rounded-[24px] border border-[#EAE4DB]/90 bg-[#FFFEFC]/88 shadow-[0_7px_24px_rgba(55,55,45,0.055)] backdrop-blur-md";

const CAMPO_CLARO =
  "w-full rounded-xl border border-[#E2DED5] bg-[#FFFEFC] px-4 py-3 text-sm text-[#394238] outline-none transition placeholder:text-[#98988F] focus:border-[#71896F] focus:ring-4 focus:ring-[#71896F]/10 disabled:cursor-not-allowed disabled:opacity-60";

function normalizarTexto(valor = "") {
  return String(valor || "").trim();
}

function normalizarBusca(valor = "") {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function somenteNumeros(valor = "") {
  return String(valor).replace(/\D/g, "");
}

function condominioFoiApagado(condominio) {
  const status = normalizarBusca(condominio?.status);

  return (
    condominio?.deleted === true ||
    condominio?.excluido === true ||
    condominio?.apagado === true ||
    condominio?.historico === true ||
    String(condominio?.deleted || "").trim().toLowerCase() === "true" ||
    String(condominio?.excluido || "").trim().toLowerCase() === "true" ||
    [
      "excluido",
      "excluida",
      "deleted",
      "apagado",
      "apagada",
      "removed",
      "historico",
      "history",
    ].includes(status)
  );
}

function converterDataFirestore(valor) {
  if (!valor) return null;

  let data = null;

  if (valor instanceof Date) {
    data = valor;
  } else if (typeof valor?.toDate === "function") {
    data = valor.toDate();
  } else if (typeof valor === "object" && Number.isFinite(valor.seconds)) {
    data = new Date(valor.seconds * 1000);
  } else {
    data = new Date(valor);
  }

  return data instanceof Date && !Number.isNaN(data.getTime())
    ? data
    : null;
}

function somarSeisMeses(data) {
  const resultado = new Date(data.getTime());
  const diaOriginal = resultado.getUTCDate();

  resultado.setUTCDate(1);
  resultado.setUTCMonth(resultado.getUTCMonth() + 6);

  const ultimoDiaDoMes = new Date(
    Date.UTC(
      resultado.getUTCFullYear(),
      resultado.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  resultado.setUTCDate(Math.min(diaOriginal, ultimoDiaDoMes));
  return resultado;
}

function obterPrazoExclusao(condominio) {
  const prazoSalvo = converterDataFirestore(
    condominio?.deletedUntil ||
      condominio?.deleted_until ||
      condominio?.restaurarAte ||
      condominio?.restaurarAteEm ||
      condominio?.excluidoAte
  );

  if (prazoSalvo) return prazoSalvo;

  const dataExclusao = converterDataFirestore(
    condominio?.deletedAt ||
      condominio?.deleted_at ||
      condominio?.excluidoEm ||
      condominio?.excluido_em
  );

  return dataExclusao ? somarSeisMeses(dataExclusao) : null;
}

function condominioApagadoExpirou(condominio) {
  if (!condominioFoiApagado(condominio)) return false;

  const status = normalizarBusca(condominio?.status);
  if (condominio?.historico === true || ["historico", "history"].includes(status)) {
    return true;
  }

  const prazo = obterPrazoExclusao(condominio);
  return Boolean(prazo && Date.now() >= prazo.getTime());
}

function classificarCondominio(condominio) {
  if (condominioFoiApagado(condominio)) return "apagados";
  return condominioEstaAtivo(condominio) ? "ativos" : "inativos";
}

function condominioEstaAtivo(condominio) {
  if (!condominio || condominioFoiApagado(condominio)) return false;

  const status = normalizarBusca(condominio?.status);
  const estadosInativos = [
    "inativo",
    "inactive",
    "arquivado",
    "archived",
    "bloqueado",
    "blocked",
    "desativado",
    "suspenso",
    "suspended",
  ];

  return (
    condominio?.ativo !== false &&
    String(condominio?.ativo ?? "").trim().toLowerCase() !== "false" &&
    condominio?.active !== false &&
    String(condominio?.active ?? "").trim().toLowerCase() !== "false" &&
    !estadosInativos.includes(status)
  );
}

function formatarDataCurta(valor) {
  const data = converterDataFirestore(valor);
  return data
    ? data.toLocaleDateString("pt-BR", { timeZone: "UTC" })
    : "";
}

function formatarDocumento(valor = "") {
  const numeros = somenteNumeros(valor);
  if (numeros.length === 11) {
    return numeros.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
  if (numeros.length === 14) {
    return numeros.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  }
  return valor;
}

function formatarTelefone(valor = "") {
  const numeros = somenteNumeros(valor);
  if (numeros.length === 10) return numeros.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  if (numeros.length === 11) return numeros.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  return valor;
}

function formatarCEP(valor = "") {
  const numeros = somenteNumeros(valor);
  if (numeros.length === 8) return numeros.replace(/(\d{5})(\d{3})/, "$1-$2");
  return valor;
}

export default function Condominios() {
  const [condominios, setCondominios] = useState([]);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("ativos");

  const [formularioAberto, setFormularioAberto] = useState(false);
  const [condominioEditando, setCondominioEditando] = useState(null);
  const formularioRef = useRef(null);

  const [condominioParaAlterarStatus, setCondominioParaAlterarStatus] = useState(null);
  const [senhaConfirmacao, setSenhaConfirmacao] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [alterandoStatus, setAlterandoStatus] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [condominioAberto, setCondominioAberto] = useState(null);
  const [condominioAcessoRapido, setCondominioAcessoRapido] = useState(null);
  const [credenciaisAdmin, setCredenciaisAdmin] = useState(null);
  const [copiado, setCopiado] = useState("");
  const [enviandoRedefinicaoUid, setEnviandoRedefinicaoUid] = useState("");

  async function carregarCondominios() {
    setCarregando(true);
    try {
      const lista = await listarCondominios();
      setCondominios(lista);
      setErro("");
    } catch (error) {
      console.error("Erro ao carregar condomínios:", error);
      setErro(error?.message || "Não foi possível carregar os condomínios.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarCondominios();
  }, []);

  function abrirCadastro() {
    setCondominioEditando(null);
    setFormularioAberto(true);
    setErro("");
    setSucesso("");
    setCredenciaisAdmin(null);
    setTimeout(() => formularioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  function abrirEdicao(condominio) {
    setCondominioEditando(condominio);
    setFormularioAberto(true);
    setErro("");
    setSucesso("");
    setCredenciaisAdmin(null);
    setTimeout(() => formularioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  async function gerarAcessoAdministrador({ condominioId, nome, email }) {
    const resultado = await criarContaAdminTemporaria({ condominioId, nome, email });
    setCredenciaisAdmin({
      nome,
      email: resultado.email || email,
      senhaTemporaria: resultado.senhaTemporaria,
    });
    return resultado;
  }

  async function enviarRedefinicaoAdmin(condominio) {
    if (!condominioEstaAtivo(condominio)) {
      setErro("Não é possível enviar redefinição de senha para um condomínio arquivado. Reative-o primeiro.");
      return;
    }

    const adminUid = String(condominio?.acessoAdministrativo?.adminUid || "").trim();
    if (!adminUid) {
      setErro("Não foi encontrado um acesso administrativo vinculado a este condomínio.");
      return;
    }

    setEnviandoRedefinicaoUid(adminUid);
    setErro("");
    setSucesso("");

    try {
      const resultado = await enviarRedefinicaoSenha({ uid: adminUid });
      setSucesso(`E-mail de redefinição de senha enviado para ${resultado.email}.`);
    } catch (error) {
      console.error("Erro ao enviar redefinição de senha:", error);
      setErro(error?.message || "Não foi possível enviar o e-mail de redefinição de senha.");
    } finally {
      setEnviandoRedefinicaoUid("");
    }
  }

  async function copiarCredencial(tipo, valor) {
    try {
      if (!navigator?.clipboard?.writeText) throw new Error("Clipboard indisponível");
      await navigator.clipboard.writeText(String(valor || ""));
      setCopiado(tipo);
      setTimeout(() => setCopiado(""), 2000);
    } catch (error) {
      console.error("Erro ao copiar:", error);
      setErro("Não foi possível copiar automaticamente. Selecione e copie o conteúdo manualmente.");
    }
  }

  async function salvarCondominio(dados) {
    setSalvando(true);
    setErro("");
    setSucesso("");
    setCredenciaisAdmin(null);

    try {
      if (condominioEditando?.id) {
        const { id, ...dadosAtualizacao } = dados;
        await editarCondominio(condominioEditando.id, dadosAtualizacao);

        const adminUid = String(condominioEditando.acessoAdministrativo?.adminUid || "").trim();

        if (adminUid) {
          try {
            await atualizarUsuarioAdministrativo({
              uid: adminUid,
              nome: dados.nomeResponsavelAdmin,
              email: dados.emailResponsavelAdmin,
            });
            setSucesso("Condomínio e acesso administrativo atualizados com sucesso.");
            setErro("");
          } catch (erroSincronizacao) {
            console.error("Erro ao sincronizar administrador:", erroSincronizacao);
            setSucesso("Os dados do condomínio foram atualizados, mas a conta administrativa precisa ser sincronizada.");
            setErro(erroSincronizacao?.message || "Não foi possível sincronizar o nome e o e-mail do administrador. Você pode tentar novamente editando o condomínio.");
          }
        } else {
          const acessoPendente =
            condominioEditando.acessoAdministrativo?.status === "pendente" &&
            !condominioEditando.acessoAdministrativo?.adminUid;

          if (acessoPendente) {
            try {
              await gerarAcessoAdministrador({
                condominioId: condominioEditando.id,
                nome: dados.nomeResponsavelAdmin,
                email: dados.emailResponsavelAdmin,
              });
              setSucesso("Condomínio atualizado e acesso administrativo criado com sucesso.");
              setErro("");
            } catch (erroAcesso) {
              console.error("Erro ao criar acesso administrativo:", erroAcesso);
              setSucesso("Condomínio atualizado. Porém, o acesso administrativo continua pendente. Você poderá tentar novamente editando este condomínio.");
              setErro(erroAcesso.message || "Não foi possível criar o acesso administrativo.");
            }
          } else {
            setSucesso("Condomínio atualizado com sucesso.");
          }
        }
      } else {
        const novoCondominio = await criarCondominio(dados);
        if (!novoCondominio?.id) {
          throw new Error("O condomínio foi processado, mas não recebemos seu identificador. Verifique a lista antes de tentar cadastrar novamente.");
        }

        try {
          await gerarAcessoAdministrador({
            condominioId: novoCondominio.id,
            nome: dados.nomeResponsavelAdmin,
            email: dados.emailResponsavelAdmin,
          });
          setSucesso("Condomínio cadastrado e acesso administrativo criado com sucesso.");
          setErro("");
        } catch (erroAcesso) {
          console.error("Condomínio salvo, mas o acesso administrativo falhou:", erroAcesso);
          setSucesso("Condomínio cadastrado com sucesso, mas o acesso administrativo ficou pendente. Edite esse condomínio na lista para tentar novamente.");
          setErro(erroAcesso.message || "Não foi possível criar o acesso administrativo.");
        }
      }

      await carregarCondominios();
      setCondominioEditando(null);
      setCondominioAberto(null);
      setFormularioAberto(false);
    } catch (error) {
      console.error("Erro ao salvar condomínio:", error);
      setErro(error?.message || "Não foi possível salvar o condomínio.");
    } finally {
      setSalvando(false);
    }
  }

  function cancelarFormulario() {
    if (salvando) return;
    setCondominioEditando(null);
    setFormularioAberto(false);
    setErro("");
  }

  function alternarCondominio(id) {
    setCondominioAberto((atual) => atual === id ? null : id);
  }

  function abrirConfirmacaoStatus(condominio) {
    setCondominioParaAlterarStatus(condominio);
    setSenhaConfirmacao("");
    setErro("");
    setSucesso("");
  }

  function fecharConfirmacaoStatus() {
    if (alterandoStatus) return;
    setCondominioParaAlterarStatus(null);
    setSenhaConfirmacao("");
    setErro("");
  }

  async function confirmarAlteracaoStatus() {
    if (!condominioParaAlterarStatus || alterandoStatus) return;

    const usuarioAtual = auth.currentUser;
    if (!usuarioAtual) {
      setErro("Sua sessão expirou. Faça login novamente.");
      return;
    }
    if (!usuarioAtual.email) {
      setErro("Não foi possível identificar sua conta.");
      return;
    }
    if (!senhaConfirmacao) {
      setErro("Digite sua senha para confirmar esta operação.");
      return;
    }

    const condominio = condominioParaAlterarStatus;
    const estavaAtivo = condominioEstaAtivo(condominio);

    try {
      setAlterandoStatus(true);
      setErro("");
      setSucesso("");

      const credencial = EmailAuthProvider.credential(usuarioAtual.email, senhaConfirmacao);
      await reauthenticateWithCredential(usuarioAtual, credencial);

      if (estavaAtivo) {
        await arquivarCondominio(condominio.id);
      } else {
        await reativarCondominio(condominio.id);
      }

      setCondominioParaAlterarStatus(null);
      setSenhaConfirmacao("");
      await carregarCondominios();

      setSucesso(
        estavaAtivo
          ? "Condomínio inativado com sucesso. Moradores, administradores, unidades e históricos foram preservados."
          : "Condomínio reativado com sucesso. Os dados, usuários e vínculos originais foram preservados."
      );
    } catch (error) {
      console.error("Erro ao alterar status do condomínio:", error);
      if (["auth/invalid-credential", "auth/wrong-password", "auth/invalid-login-credentials"].includes(error?.code)) {
        setErro("Senha incorreta. A operação não foi realizada.");
      } else if (error?.code === "auth/too-many-requests") {
        setErro("Muitas tentativas. Aguarde alguns instantes antes de tentar novamente.");
      } else {
        setErro(error?.message || "Não foi possível alterar o status do condomínio.");
      }
    } finally {
      setAlterandoStatus(false);
    }
  }

  const totais = useMemo(() => {
    return condominios.reduce(
      (resultado, condominio) => {
        const categoria = classificarCondominio(condominio);
        resultado[categoria] += 1;
        return resultado;
      },
      { ativos: 0, inativos: 0, apagados: 0 }
    );
  }, [condominios]);

  const condominiosFiltrados = useMemo(() => {
    const termo = normalizarBusca(busca);

    return condominios.filter((condominio) => {
      if (classificarCondominio(condominio) !== filtroStatus) return false;
      if (!termo) return true;

      const campos = [
        condominio.nome,
        condominio.codigoInterno,
        condominio.codigo_interno,
        condominio.codigo,
        condominio.codigoCondominio,
        condominio.codigo_condominio,
        condominio.documento,
        condominio.cidade,
        condominio.estado,
        condominio.bairro,
        condominio.endereco,
        condominio.status,
        condominio.nomeResponsavelAdmin,
        condominio.emailResponsavelAdmin,
        condominio.deletedReason,
      ];

      return campos.some((campo) => normalizarBusca(campo).includes(termo));
    });
  }, [condominios, busca, filtroStatus]);

  const botoesResumo = [
    {
      id: "ativos",
      label: "Ativos",
      descricao: "Com acesso habilitado",
      quantidade: totais.ativos,
      icon: CheckCircle2,
    },
    {
      id: "inativos",
      label: "Inativos",
      descricao: "Acesso suspenso, dados preservados",
      quantidade: totais.inativos,
      icon: PauseCircle,
    },
    {
      id: "apagados",
      label: "Apagados",
      descricao: "Inclui registros mantidos como histórico",
      quantidade: totais.apagados,
      icon: Trash2,
    },
  ];

  const acessoRapidoDados = condominioAcessoRapido?.acessoAdministrativo || {};
  const acessoRapidoUid = String(acessoRapidoDados.adminUid || "").trim();
  const acessoRapidoNome =
    condominioAcessoRapido?.nomeResponsavelAdmin ||
    acessoRapidoDados.nomeResponsavelAdmin ||
    "Não informado";
  const acessoRapidoEmail =
    condominioAcessoRapido?.emailResponsavelAdmin ||
    acessoRapidoDados.emailResponsavelAdmin ||
    "Não informado";
  const acessoRapidoStatus = acessoRapidoDados.status || (acessoRapidoUid ? "criado" : "pendente");
  const acessoRapidoPodeRedefinir =
    Boolean(condominioAcessoRapido && acessoRapidoUid) &&
    condominioEstaAtivo(condominioAcessoRapido);
  const acessoRapidoEnviando =
    Boolean(acessoRapidoUid) && enviandoRedefinicaoUid === acessoRapidoUid;

  return (
    <div className="space-y-6 bg-transparent text-[#343A33]">
      {/* CABEÇALHO DA PÁGINA */}
      <section className="flex flex-col gap-4 px-1 pt-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#30382F] sm:text-3xl">Condomínios</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#85877E]">
            Gerencie os empreendimentos, responsáveis administrativos e informações de cada condomínio.
          </p>
        </div>

        <button
          type="button"
          onClick={formularioAberto ? cancelarFormulario : abrirCadastro}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 self-start rounded-xl bg-[#E98536] px-5 py-3 text-sm font-semibold text-white shadow-[0_7px_18px_rgba(233,133,54,0.20)] transition hover:bg-[#D9782E] active:scale-[0.98] sm:self-auto"
        >
          {formularioAberto ? <X size={19} /> : <ClipboardPlus size={19} />}
          {formularioAberto ? "Fechar formulário" : "Cadastrar condomínio"}
        </button>
      </section>

      {/* MENSAGENS */}
      {sucesso && (
        <div role="status" className="flex items-start justify-between gap-4 rounded-2xl border border-[#D9E6D5] bg-[#EAF1E6]/95 px-5 py-4 shadow-sm backdrop-blur-sm">
          <div className="flex items-start gap-3">
            <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#71896F]" />
            <p className="text-sm font-medium leading-6 text-[#526B4E]">{sucesso}</p>
          </div>
          <button type="button" onClick={() => setSucesso("")} aria-label="Fechar mensagem" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#71896F] transition hover:bg-[#DCE8D7]"><X className="h-4 w-4" /></button>
        </div>
      )}

      {erro && !condominioParaAlterarStatus && (
        <div role="alert" className="flex items-start justify-between gap-4 rounded-2xl border border-[#F0D9C3] bg-[#FBF0E5]/95 px-5 py-4 shadow-sm backdrop-blur-sm">
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#C27A3D]" />
            <p className="text-sm font-medium leading-6 text-[#965F32]">{erro}</p>
          </div>
          <button type="button" onClick={() => setErro("")} aria-label="Fechar mensagem" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#C27A3D] transition hover:bg-[#F5E5D5]"><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* FORMULÁRIO NA PRÓPRIA PÁGINA */}
      {formularioAberto && (
        <section ref={formularioRef} className="scroll-mt-5 space-y-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.13em] text-[#84917F]">{condominioEditando ? "Atualização cadastral" : "Novo empreendimento"}</p>
              <h2 className="mt-1 text-lg font-semibold text-[#30382F]">{condominioEditando ? "Editar informações" : "Preencha os dados do condomínio"}</h2>
            </div>
            <button type="button" onClick={cancelarFormulario} disabled={salvando} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#85877E] transition hover:bg-white hover:text-[#394238] disabled:opacity-50" aria-label="Fechar formulário"><X size={19} /></button>
          </div>
          <CondominioForm
            initialData={condominioEditando}
            onSubmit={salvarCondominio}
            onCancel={cancelarFormulario}
            salvando={salvando}
          />
        </section>
      )}

      {/* CREDENCIAIS DO ADMINISTRADOR */}
      {credenciaisAdmin && (
        <section className={`${CARD_CLARO} space-y-5 p-5 sm:p-7`}>
          <div className="flex items-start gap-3">
            <KeyRound className="mt-1 h-6 w-6 shrink-0 text-[#71896F]" />
            <div>
              <h2 className="text-lg font-semibold text-[#30382F]">Acesso administrativo criado</h2>
              <p className="mt-1 text-sm leading-6 text-[#85877E]">Guarde estas informações e encaminhe ao responsável pelo condomínio. A senha é temporária.</p>
            </div>
          </div>
          <div className="space-y-3">
            <CampoCredencial label="Responsável" valor={credenciaisAdmin.nome} onCopiar={() => copiarCredencial("nome", credenciaisAdmin.nome)} copiado={copiado === "nome"} />
            <CampoCredencial label="E-mail de acesso" valor={credenciaisAdmin.email} onCopiar={() => copiarCredencial("email", credenciaisAdmin.email)} copiado={copiado === "email"} />
            <CampoCredencial label="Senha temporária" valor={credenciaisAdmin.senhaTemporaria} onCopiar={() => copiarCredencial("senha", credenciaisAdmin.senhaTemporaria)} copiado={copiado === "senha"} />
          </div>
          <p className="text-xs leading-5 text-[#85877E]">No primeiro acesso, o administrador deverá alterar a senha temporária. Esta senha não será exibida novamente depois que você sair desta tela.</p>
          <button type="button" onClick={() => setCredenciaisAdmin(null)} className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E4DED3] bg-white px-4 py-3 text-sm font-semibold text-[#60685D] transition hover:bg-[#F5F2EC]">Fechar credenciais</button>
        </section>
      )}

      {/* RESUMO — BOTÕES DE FILTRO NO PADRÃO DA SIDEBAR */}
      <section
        aria-label="Resumo e filtros de condomínios"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        {botoesResumo.map((botao) => {
          const selecionado = filtroStatus === botao.id;
          const Icon = botao.icon;

          return (
            <button
              key={botao.id}
              type="button"
              onClick={() => setFiltroStatus(botao.id)}
              aria-pressed={selecionado}
              className={`
                group
                flex
                min-h-[82px]
                items-center
                gap-4
                rounded-[16px]
                border
                px-5
                py-4
                text-left
                transition-all
                duration-200
                ${
                  selecionado
                    ? "border-[#71896F] bg-[#71896F] text-white shadow-[0_6px_16px_rgba(89,119,88,0.18)]"
                    : "border-[#E8E1D7] bg-[#FBF8F2]/88 text-[#505B50] hover:bg-[#EEF0E8] hover:text-[#526D53]"
                }
              `}
            >
              <Icon
                className={`h-[26px] w-[26px] shrink-0 ${
                  selecionado ? "text-white" : "text-[#71846F]"
                }`}
                strokeWidth={1.9}
                aria-hidden="true"
              />

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{botao.label}</span>
                <span
                  className={`mt-0.5 block text-[11px] leading-4 ${
                    selecionado ? "text-white/75" : "text-[#85877E]"
                  }`}
                >
                  {botao.descricao}
                </span>
              </span>

              <span className="text-[26px] font-bold tabular-nums tracking-tight">
                {carregando ? "—" : botao.quantidade.toLocaleString("pt-BR")}
              </span>
            </button>
          );
        })}
      </section>

      {/* LISTAGEM */}
      <section className={`${CARD_CLARO} overflow-hidden`}>
        <div className="border-b border-[#EEE9E1] px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Building2 size={20} className="text-[#71896F]" />
                <h2 className="text-lg font-semibold text-[#30382F]">Lista de Condomínios</h2>
              </div>
            </div>
            <div className="relative w-full lg:max-w-[330px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#84917F]" />
              <input type="search" value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Buscar nesta lista..." aria-label="Buscar condomínio na lista" className={`${CAMPO_CLARO} h-11 rounded-full pl-10 pr-4`} />
            </div>
          </div>

        </div>

        <div className="p-4 sm:p-6">
          {carregando && (
            <div className="flex min-h-[190px] flex-col items-center justify-center text-center">
              <LoaderCircle className="h-8 w-8 animate-spin text-[#71896F]" />
              <p className="mt-3 text-sm text-[#85877E]">Carregando condomínios...</p>
            </div>
          )}

          {!carregando && condominios.length === 0 && (
            <div className="flex min-h-[250px] flex-col items-center justify-center px-5 text-center">
              <Building2 size={34} strokeWidth={1.7} className="text-[#71896F]" />
              <h3 className="mt-4 text-lg font-semibold text-[#30382F]">Nenhum condomínio cadastrado</h3>
              <p className="mt-2 max-w-md text-sm leading-6 text-[#85877E]">Cadastre o primeiro empreendimento para começar a organizar a plataforma.</p>
              <button type="button" onClick={abrirCadastro} className="mt-5 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#E98536] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#D9782E]"><ClipboardPlus size={18} />Cadastrar condomínio</button>
            </div>
          )}

          {!carregando && condominios.length > 0 && condominiosFiltrados.length === 0 && (
            <div className="flex min-h-[220px] flex-col items-center justify-center px-5 text-center">
              <Search size={29} strokeWidth={1.7} className="text-[#85877E]" />
              <h3 className="mt-4 font-semibold text-[#30382F]">
                {busca.trim()
                  ? "Nenhum resultado encontrado"
                  : `Nenhum condomínio ${filtroStatus === "ativos" ? "ativo" : filtroStatus === "inativos" ? "inativo" : "apagado"}`}
              </h3>
              <p className="mt-2 text-sm text-[#85877E]">
                {busca.trim()
                  ? "Tente outro nome, documento ou endereço."
                  : "Esta categoria ainda não possui registros."}
              </p>
            </div>
          )}

          {!carregando && condominiosFiltrados.length > 0 && (
            <div className="overflow-x-auto">
              <div className="min-w-[940px]">
                {/* CABEÇALHO DAS COLUNAS — FORA DO CARD DA LISTA */}
                <div className="grid grid-cols-[minmax(190px,1.35fr)_minmax(220px,1.55fr)_minmax(140px,0.95fr)_minmax(110px,0.7fr)_minmax(126px,0.8fr)] items-center gap-4 px-5 py-3 text-center text-[10px] font-semibold uppercase tracking-[0.07em] text-[#737D6E]">
                  <span>Condomínio</span>
                  <span>Endereço</span>
                  <span>Cidade / UF</span>
                  <span>Status</span>
                  <span>Ações</span>
                </div>

                {/* CARD COMEÇA NA PRIMEIRA LINHA DE CONDOMÍNIO */}
                <div className="overflow-hidden rounded-[18px] border border-[#EAE4DB] bg-[#FFFEFC]/65">
                  {condominiosFiltrados.map((condominio) => (
                    <CondominioLinha
                      key={condominio.id}
                      condominio={condominio}
                      expandido={condominioAberto === condominio.id}
                      onAlternar={() => alternarCondominio(condominio.id)}
                      onEditar={abrirEdicao}
                      onAlterarStatus={abrirConfirmacaoStatus}
                      onAbrirAcesso={() => setCondominioAcessoRapido(condominio)}
                      onEnviarRedefinicao={enviarRedefinicaoAdmin}
                      enviandoRedefinicaoUid={enviandoRedefinicaoUid}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ACESSO RÁPIDO DO CONDOMÍNIO */}
      {condominioAcessoRapido && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#30382F]/45 px-4 py-6 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !acessoRapidoEnviando) {
              setCondominioAcessoRapido(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-acesso-rapido-condominio"
            className="w-full max-w-lg rounded-[25px] border border-[#EAE4DB] bg-[#FFFEFC] p-6 shadow-[0_24px_70px_rgba(40,45,35,0.20)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <KeyRound className="mt-1 h-6 w-6 shrink-0 text-[#71896F]" />
                <div>
                  <h2 id="titulo-acesso-rapido-condominio" className="text-xl font-semibold text-[#30382F]">
                    Acesso do condomínio
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-[#85877E]">
                    Informações da conta administrativa e recuperação de acesso.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCondominioAcessoRapido(null)}
                disabled={acessoRapidoEnviando}
                aria-label="Fechar acesso rápido"
                className="shrink-0 text-[#85877E] transition hover:text-[#394238] disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 border-b border-[#EAE4DB] pb-4">
              <p className="text-xs font-medium text-[#92938A]">Condomínio</p>
              <p className="mt-1 break-words text-base font-semibold text-[#394238]">
                {condominioAcessoRapido.nome || "Condomínio sem nome"}
              </p>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-medium text-[#92938A]">Responsável administrativo</p>
                <p className="mt-1 break-words text-sm font-semibold text-[#485146]">{acessoRapidoNome}</p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#92938A]">E-mail de acesso</p>
                <p className="mt-1 break-all text-sm font-semibold text-[#485146]">{acessoRapidoEmail}</p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#92938A]">Situação da conta</p>
                <p className="mt-1 text-sm font-semibold capitalize text-[#485146]">
                  {acessoRapidoUid
                    ? acessoRapidoStatus === "criado"
                      ? "Acesso criado"
                      : String(acessoRapidoStatus).replace(/_/g, " ")
                    : "Acesso pendente"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#92938A]">Primeiro acesso</p>
                <p className="mt-1 text-sm font-semibold text-[#485146]">
                  {acessoRapidoDados.primeiroAcessoConcluido === true
                    ? "Concluído"
                    : acessoRapidoUid
                      ? "Aguardando conclusão"
                      : "Ainda não criado"}
                </p>
              </div>
            </div>

            {!acessoRapidoUid && (
              <div className="mt-5 border-t border-[#EAE4DB] pt-4">
                <p className="text-sm leading-6 text-[#8A704D]">
                  O acesso administrativo ainda não foi criado. Edite o cadastro do condomínio para tentar concluir a criação do acesso.
                </p>
              </div>
            )}

            {acessoRapidoUid && !acessoRapidoPodeRedefinir && (
              <div className="mt-5 border-t border-[#EAE4DB] pt-4">
                <p className="text-sm leading-6 text-[#8A704D]">
                  O envio de redefinição fica disponível quando o condomínio estiver ativo.
                </p>
              </div>
            )}

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setCondominioAcessoRapido(null)}
                disabled={acessoRapidoEnviando}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#E4DED3] bg-white px-4 py-3 text-sm font-semibold text-[#60685D] transition hover:bg-[#F5F2EC] disabled:opacity-50"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => enviarRedefinicaoAdmin(condominioAcessoRapido)}
                disabled={!acessoRapidoPodeRedefinir || acessoRapidoEnviando}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#71896F] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#5E785C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {acessoRapidoEnviando ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <KeyRound size={17} />
                )}
                {acessoRapidoEnviando ? "Enviando link..." : "Enviar link de redefinição"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMAÇÃO COM SENHA */}
      {condominioParaAlterarStatus && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#30382F]/45 px-4 py-6 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) fecharConfirmacaoStatus(); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="titulo-status-condominio" className="w-full max-w-md rounded-[25px] border border-[#EAE4DB] bg-[#FFFEFC] p-6 shadow-[0_24px_70px_rgba(40,45,35,0.20)] sm:p-7">
            <div className="flex items-start gap-3">
              {condominioEstaAtivo(condominioParaAlterarStatus) ? (
                <Archive size={24} className="mt-1 shrink-0 text-[#C27A3D]" />
              ) : (
                <RotateCcw size={24} className="mt-1 shrink-0 text-[#71896F]" />
              )}
              <div>
                <h2 id="titulo-status-condominio" className="text-xl font-semibold text-[#30382F]">{condominioEstaAtivo(condominioParaAlterarStatus) ? "Inativar condomínio?" : "Reativar condomínio?"}</h2>
                <p className="mt-2 text-sm leading-6 text-[#73796F]">{condominioEstaAtivo(condominioParaAlterarStatus) ? "O condomínio ficará sem acesso, mas seus dados, moradores, administradores, unidades e históricos serão preservados." : "O condomínio voltará a ficar ativo, recuperando o acesso com seus vínculos e cadastros originais."}</p>
                <p className="mt-3 break-words font-semibold text-[#485146]">{condominioParaAlterarStatus.nome}</p>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-[#EAE4DB] bg-[#F8F6F1] p-4">
              <p className="text-sm leading-6 text-[#73796F]">Esta operação não apaga documentos. Nenhum usuário, unidade ou informação histórica será excluído. Você poderá reativar este condomínio posteriormente.</p>
            </div>

            <div className="mt-6">
              <label htmlFor="senha-confirmacao-condominio" className="mb-2 block text-sm font-semibold text-[#535E50]">Confirme sua senha de Super Admin</label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#84917F]" />
                <input id="senha-confirmacao-condominio" type="password" value={senhaConfirmacao} onChange={(event) => setSenhaConfirmacao(event.target.value)} placeholder="Digite sua senha" autoFocus disabled={alterandoStatus} className={`${CAMPO_CLARO} pl-12`} />
              </div>
            </div>

            {erro && <div className="mt-4 rounded-xl border border-[#F0D9C3] bg-[#FBF0E5] p-3"><p role="alert" className="text-sm text-[#965F32]">{erro}</p></div>}

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={fecharConfirmacaoStatus} disabled={alterandoStatus} className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#E4DED3] bg-white px-4 py-3 text-sm font-semibold text-[#60685D] transition hover:bg-[#F5F2EC] disabled:opacity-50">Cancelar</button>
              <button type="button" onClick={confirmarAlteracaoStatus} disabled={alterandoStatus} className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition disabled:opacity-60 ${condominioEstaAtivo(condominioParaAlterarStatus) ? "bg-[#E98536] hover:bg-[#D9782E]" : "bg-[#71896F] hover:bg-[#5E785C]"}`}>
                {alterandoStatus ? <LoaderCircle size={17} className="animate-spin" /> : condominioEstaAtivo(condominioParaAlterarStatus) ? <Archive size={17} /> : <RotateCcw size={17} />}
                {alterandoStatus ? "Atualizando..." : condominioEstaAtivo(condominioParaAlterarStatus) ? "Confirmar inativação" : "Confirmar reativação"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CampoCredencial({ label, valor, onCopiar, copiado }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-[#85877E]">{label}</p>
      <div className="flex items-center gap-2 rounded-2xl border border-[#EAE4DB] bg-[#F8F6F1] p-3">
        <p className="min-w-0 flex-1 break-all text-sm font-medium text-[#485146]">{valor}</p>
        <button type="button" onClick={onCopiar} aria-label={`Copiar ${label}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#71896F] transition hover:bg-[#E8EFE4]">
          {copiado ? <Check size={19} /> : <Copy size={19} />}
        </button>
      </div>
    </div>
  );
}

function formatarUF(estado = "") {
  const valor = String(estado || "").trim();
  if (!valor) return "";
  if (valor.length === 2) return valor.toUpperCase();

  const estados = {
    acre: "AC",
    alagoas: "AL",
    amapá: "AP",
    amapa: "AP",
    amazonas: "AM",
    bahia: "BA",
    ceará: "CE",
    ceara: "CE",
    "distrito federal": "DF",
    "espírito santo": "ES",
    "espirito santo": "ES",
    goiás: "GO",
    goias: "GO",
    maranhão: "MA",
    maranhao: "MA",
    "mato grosso": "MT",
    "mato grosso do sul": "MS",
    "minas gerais": "MG",
    pará: "PA",
    para: "PA",
    paraíba: "PB",
    paraiba: "PB",
    paraná: "PR",
    parana: "PR",
    pernambuco: "PE",
    piauí: "PI",
    piaui: "PI",
    "rio de janeiro": "RJ",
    "rio grande do norte": "RN",
    "rio grande do sul": "RS",
    rondônia: "RO",
    rondonia: "RO",
    roraima: "RR",
    "santa catarina": "SC",
    "são paulo": "SP",
    "sao paulo": "SP",
    sergipe: "SE",
    tocantins: "TO",
  };

  return estados[normalizarBusca(valor)] || valor.toUpperCase();
}

function CondominioLinha({
  condominio,
  expandido,
  onAlternar,
  onEditar,
  onAlterarStatus,
  onAbrirAcesso,
  onEnviarRedefinicao,
  enviandoRedefinicaoUid,
}) {
  const ativo = condominioEstaAtivo(condominio);
  const apagado = condominioFoiApagado(condominio);
  const historico = condominioApagadoExpirou(condominio);
  const prazoExclusao = obterPrazoExclusao(condominio);
  const enderecoLinha = [
    condominio.endereco,
    condominio.numero ? `nº ${condominio.numero}` : "",
  ].filter(Boolean).join(", ");
  const enderecoCompleto = [
    condominio.endereco,
    condominio.numero ? `nº ${condominio.numero}` : "",
    condominio.complemento,
    condominio.bairro,
    condominio.cidade,
    condominio.estado,
  ].filter(Boolean).join(", ");
  const cidadeUF = [condominio.cidade, formatarUF(condominio.estado)]
    .filter(Boolean)
    .join(" / ");
  const codigoInterno =
    condominio.codigoInterno ||
    condominio.codigo_interno ||
    condominio.codigo ||
    condominio.codigoCondominio ||
    condominio.codigo_condominio ||
    "—";

  const areasComuns = Array.isArray(condominio.areasComuns) ? condominio.areasComuns : [];
  const documentoFormatado = formatarDocumento(condominio.documento);
  const telefoneFormatado = formatarTelefone(condominio.telefone);
  const cepFormatado = formatarCEP(condominio.cep);

  const adminUid = String(condominio.acessoAdministrativo?.adminUid || "").trim();
  const nomeResponsavelAdmin = condominio.nomeResponsavelAdmin || condominio.acessoAdministrativo?.nomeResponsavelAdmin || "";
  const emailResponsavelAdmin = condominio.emailResponsavelAdmin || condominio.acessoAdministrativo?.emailResponsavelAdmin || "";
  const enviandoRedefinicao = Boolean(adminUid) && enviandoRedefinicaoUid === adminUid;
  const acessoPendente = condominio.acessoAdministrativo?.status === "pendente" && !adminUid;

  return (
    <article className={`border-b border-[#EAE4DB]/90 last:border-b-0 transition-colors ${expandido ? "bg-[#F8F8F2]/90" : "bg-transparent hover:bg-white/45"}`}>
      {/* LINHA PRINCIPAL — COLUNAS */}
      <div className="grid grid-cols-[minmax(190px,1.35fr)_minmax(220px,1.55fr)_minmax(140px,0.95fr)_minmax(110px,0.7fr)_minmax(126px,0.8fr)] items-center gap-4 px-5 py-4">
        <div className="min-w-0 text-center">
          <p className="truncate text-[13px] font-semibold text-[#30382F]" title={condominio.nome || "Condomínio sem nome"}>
            {condominio.nome || "Condomínio sem nome"}
          </p>
          {acessoPendente && (
            <span className="mt-1 inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#A96631]">
              <CircleAlert size={12} /> Acesso pendente
            </span>
          )}
        </div>

        <p className="truncate text-center text-xs text-[#73796F]" title={enderecoLinha || "Endereço não informado"}>
          {enderecoLinha || "Endereço não informado"}
        </p>

        <p className="truncate text-center text-xs text-[#73796F]" title={cidadeUF || "—"}>
          {cidadeUF || "—"}
        </p>

        <div className="flex justify-center">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold text-white ${
              historico
                ? "border-[#858B82] bg-[#858B82]"
                : apagado
                  ? "border-[#C65353] bg-[#C65353]"
                  : ativo
                    ? "border-[#71896F] bg-[#71896F]"
                    : "border-[#E98536] bg-[#E98536]"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
            {historico ? "Histórico" : apagado ? "Apagado" : ativo ? "Ativo" : "Inativo"}
          </span>
        </div>

        <div className="flex items-center justify-center gap-2.5">
          {!apagado && (
            <button
              type="button"
              onClick={() => onEditar(condominio)}
              aria-label={`Editar ${condominio.nome || "condomínio"}`}
              title="Editar condomínio"
              className="inline-flex h-8 w-8 items-center justify-center text-[#71896F] transition hover:text-[#526D53] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#71896F]/40"
            >
              <Pencil size={17} strokeWidth={1.9} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onAbrirAcesso(condominio)}
            aria-label={`Abrir informações de acesso de ${condominio.nome || "condomínio"}`}
            title="Acesso administrativo e redefinição de senha"
            className="inline-flex h-8 w-8 items-center justify-center text-[#71896F] transition hover:text-[#526D53] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#71896F]/40"
          >
            <KeyRound size={18} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={onAlternar}
            aria-expanded={expandido}
            aria-label={expandido ? `Fechar dados de ${condominio.nome}` : `Abrir dados de ${condominio.nome}`}
            title={expandido ? "Fechar dados" : "Ver dados do condomínio"}
            className="inline-flex h-8 w-8 items-center justify-center text-[#71896F] transition hover:text-[#526D53] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#71896F]/40"
          >
            <ChevronDown
              size={19}
              strokeWidth={2}
              className={`transition-transform duration-200 ${expandido ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* DETALHES EXPANSÍVEIS */}
      {expandido && (
        <div className="mx-5 mb-5 border-t border-[#E5E9DE] px-2 pt-5">
          <div className="space-y-5">
            {apagado ? (
              <div className={`rounded-xl border p-3 ${historico ? "border-[#DADDD5] bg-[#F0F1EC]/90" : "border-[#F0D9C3] bg-[#FBF0E5]/90"}`}>
                <p className={`text-sm font-semibold ${historico ? "text-[#646D60]" : "text-[#965F32]"}`}>
                  {historico ? "Registro arquivado como histórico" : "Condomínio apagado"}
                </p>
                <p className={`mt-1 text-xs leading-5 ${historico ? "text-[#73796F]" : "text-[#9A704C]"}`}>
                  {prazoExclusao
                    ? historico
                      ? `O prazo de restauração terminou em ${formatarDataCurta(prazoExclusao)}. Este registro permanece disponível apenas para consulta histórica.`
                      : `Este registro permanece no período de recuperação até ${formatarDataCurta(prazoExclusao)}. Depois dessa data, ficará disponível apenas como histórico.`
                    : "A exclusão está registrada, mas não foi possível identificar a data limite de restauração. O registro permanece preservado para consulta."}
                </p>
              </div>
            ) : !ativo ? (
              <div className="rounded-xl border border-[#E5DED1] bg-[#F4F0E8]/90 p-3">
                <p className="text-sm font-semibold text-[#75694F]">Condomínio inativo</p>
                <p className="mt-1 text-xs leading-5 text-[#857A64]">
                  Dados, moradores, administradores, unidades e históricos permanecem preservados. Reative para restaurar o acesso.
                </p>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <InfoLinha label="Código interno" valor={codigoInterno} />
              {documentoFormatado && <InfoLinha label="CPF / CNPJ" valor={documentoFormatado} />}
              {cepFormatado && <InfoLinha label="CEP" valor={cepFormatado} />}
              {condominio.pais && <InfoLinha label="País" valor={condominio.pais} />}
              {telefoneFormatado && <InfoComIcone icon={Phone} label="Telefone" valor={telefoneFormatado} />}
              {condominio.email && <InfoComIcone icon={Mail} label="E-mail do condomínio" valor={condominio.email} />}
              {enderecoCompleto && <InfoComIcone icon={MapPin} label="Endereço completo" valor={enderecoCompleto} />}
            </div>

            {(adminUid || nomeResponsavelAdmin || emailResponsavelAdmin) && (
              <div className="border-t border-[#EAE4DB] pt-4">
                <div className="flex items-center gap-2">
                  <UsersRound size={17} className="text-[#71896F]" />
                  <p className="text-xs font-semibold uppercase tracking-[0.10em] text-[#85877E]">
                    Responsável administrativo
                  </p>
                </div>
                {nomeResponsavelAdmin && (
                  <p className="mt-2 break-words text-sm font-semibold text-[#394238]">{nomeResponsavelAdmin}</p>
                )}
                {emailResponsavelAdmin && (
                  <p className="mt-1 break-all text-sm text-[#73796F]">{emailResponsavelAdmin}</p>
                )}
                {adminUid && (
                  <div className="mt-4 border-t border-[#EAE4DB] pt-4">
                    <button
                      type="button"
                      onClick={() => onEnviarRedefinicao(condominio)}
                      disabled={enviandoRedefinicao || !ativo}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#71896F] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5E785C] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {enviandoRedefinicao ? <LoaderCircle size={15} className="animate-spin" /> : <KeyRound size={15} />}
                      {enviandoRedefinicao ? "Enviando e-mail..." : "Enviar redefinição de senha"}
                    </button>
                    <p className="mt-2 text-xs leading-5 text-[#92938A]">
                      O link será enviado ao e-mail atualmente cadastrado na conta do administrador.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-x-5 gap-y-3 border-t border-[#EAE4DB] pt-4 sm:grid-cols-4">
              <MiniDado label="Blocos" valor={condominio.blocos ?? 0} icon={Building2} />
              <MiniDado label="Apartamentos" valor={condominio.apartamentos ?? 0} icon={Home} />
              <MiniDado label="Vagas garagem" valor={condominio.vagasGaragem ?? 0} icon={Car} />
              <MiniDado label="Vagas visitantes" valor={condominio.vagasVisitantes ?? 0} icon={Car} />
            </div>

            {areasComuns.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.10em] text-[#85877E]">Áreas comuns</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {areasComuns.map((area) => (
                    <span key={area} className="rounded-full border border-[#DDE6D8] bg-[#EDF2E9]/80 px-3 py-1.5 text-xs font-medium text-[#627A5D]">
                      {area}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!apagado && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#EEE9E1] pt-4">
                <button
                  type="button"
                  onClick={() => onAlterarStatus(condominio)}
                  className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition ${ativo ? "bg-[#E98536] hover:bg-[#D9782E]" : "bg-[#71896F] hover:bg-[#5E785C]"}`}
                >
                  {ativo ? <><Archive size={15} />Inativar</> : <><RotateCcw size={15} />Reativar</>}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

function MiniDado({ label, valor, icon: Icon }) {
  return (
    <div className="min-w-0 py-1">
      <div className="flex items-center gap-2 text-[#71896F]">
        <Icon size={15} strokeWidth={1.8} />
        <span className="truncate text-[11px] font-medium text-[#85877E]">{label}</span>
      </div>
      <p className="mt-1 pl-[23px] text-base font-bold tabular-nums text-[#394238]">{valor}</p>
    </div>
  );
}

function InfoLinha({ label, valor }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-[#92938A]">{label}</p>
      <p className="mt-1 break-words text-sm text-[#485146]">{valor}</p>
    </div>
  );
}

function InfoComIcone({ icon: Icon, label, valor }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <Icon size={17} className="mt-0.5 shrink-0 text-[#71896F]" />
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-[#92938A]">{label}</p>
        <p className="mt-1 break-words text-sm text-[#485146]">{valor}</p>
      </div>
    </div>
  );
}
