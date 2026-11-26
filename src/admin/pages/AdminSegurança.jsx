
import React, { useEffect, useMemo, useState } from "react";

import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Info,
  Clock,
  Phone,
  UserRound,
  CalendarDays,
  Plus,
  Search,
  CheckCircle2,
  History,
  X,
  ChevronDown,
  Building2,
  ClipboardList,
  ArrowUpRight,
  RefreshCw,
  LoaderCircle,
  MapPin,
  AlertCircle,
  Save,
} from "lucide-react";

import {
  consultarSegurancaCondominio,
  salvarSituacaoSegurancaCondominio,
  salvarAvisoSegurancaCondominio,
  atualizarStatusAvisoSeguranca,
} from "@/auth/moradaApi";

/* =========================================================
   CONFIGURAÇÕES VISUAIS
========================================================= */

const STATUS_CONDOMINIO = {
  normal: {
    label: "Situação normal",
    descricao:
      "Nenhuma situação de segurança sinalizada como crítica.",
    icon: ShieldCheck,
    color: "text-emerald-300",
    bg: "bg-emerald-400/10",
    border: "border-emerald-300/20",
  },

  atencao: {
    label: "Atenção",
    descricao:
      "Existe uma situação que exige atenção no condomínio.",
    icon: AlertTriangle,
    color: "text-amber-300",
    bg: "bg-amber-400/10",
    border: "border-amber-300/20",
  },

  interdicao: {
    label: "Interdição",
    descricao:
      "Existe uma área ou equipamento com interdição registrada.",
    icon: ShieldAlert,
    color: "text-red-300",
    bg: "bg-red-400/10",
    border: "border-red-300/20",
  },
};

const GRAVIDADES = {
  informativo: {
    label: "Informativo",
    color: "text-sky-300",
    bg: "bg-sky-400/10",
  },

  atencao: {
    label: "Atenção",
    color: "text-amber-300",
    bg: "bg-amber-400/10",
  },

  interdicao: {
    label: "Interdição",
    color: "text-red-300",
    bg: "bg-red-400/10",
  },
};

const FORM_AVISO_INICIAL = {
  titulo: "",
  descricao: "",
  local: "",
  gravidade: "atencao",
};

const CLASSE_INPUT =
  "w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#9BC5A0]";

const CLASSE_BOTAO =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#6F9272] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-black/10 transition hover:bg-[#5C7D60] disabled:cursor-not-allowed disabled:opacity-50";

/* =========================================================
   FUNÇÕES AUXILIARES
========================================================= */

function formatarDataHora(data) {
  if (!data) return "";

  const valor = new Date(data);

  if (Number.isNaN(valor.getTime())) {
    return "";
  }

  return valor.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatarTelefone(telefone) {
  return String(telefone || "").trim();
}

function obterMensagemErro(erro) {
  return (
    erro?.message ||
    "Não foi possível concluir a operação. Tente novamente."
  );
}

function Campo({ label, children }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-sm font-medium text-white/75">
        {label}
      </span>

      {children}
    </label>
  );
}

/* =========================================================
   COMPONENTE DE MENSAGEM
========================================================= */

function Mensagem({ tipo, texto, aoFechar }) {
  if (!texto) return null;

  const sucesso = tipo === "sucesso";

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-4 ${
        sucesso
          ? "border-emerald-300/20 bg-emerald-400/10"
          : "border-rose-300/20 bg-rose-400/10"
      }`}
    >
      {sucesso ? (
        <CheckCircle2
          size={19}
          className="mt-0.5 shrink-0 text-emerald-300"
        />
      ) : (
        <AlertCircle
          size={19}
          className="mt-0.5 shrink-0 text-rose-300"
        />
      )}

      <p
        className={`flex-1 text-sm leading-relaxed ${
          sucesso ? "text-emerald-100" : "text-rose-100"
        }`}
      >
        {texto}
      </p>

      <button
        type="button"
        onClick={aoFechar}
        aria-label="Fechar mensagem"
        className="rounded-lg p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
      >
        <X size={17} />
      </button>
    </div>
  );
}

/* =========================================================
   PÁGINA SEGURANÇA
========================================================= */

function AdminSeguranca() {
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);

  const [salvandoSituacao, setSalvandoSituacao] =
    useState(false);

  const [salvandoAviso, setSalvandoAviso] =
    useState(false);

  const [avisoEmAtualizacao, setAvisoEmAtualizacao] =
    useState("");

  const [situacao, setSituacao] = useState("normal");
  const [telefoneGuarita, setTelefoneGuarita] =
    useState("");

  const [porteiroDoDia, setPorteiroDoDia] =
    useState(null);

  const [avisos, setAvisos] = useState([]);

  const [modalAberto, setModalAberto] = useState(false);
  const [mostrarHistorico, setMostrarHistorico] =
    useState(false);

  const [busca, setBusca] = useState("");

  const [novoAviso, setNovoAviso] = useState(
    FORM_AVISO_INICIAL
  );

  const [mensagem, setMensagem] = useState({
    tipo: "",
    texto: "",
  });

  /* =======================================================
     MENSAGENS
  ======================================================= */

  function notificar(tipo, texto) {
    setMensagem({
      tipo,
      texto,
    });
  }

  function limparMensagem() {
    setMensagem({
      tipo: "",
      texto: "",
    });
  }

  /* =======================================================
     CONSULTAR DADOS NO WORKER
  ======================================================= */

  async function carregarDados(mostrarIndicador = true) {
    if (mostrarIndicador) {
      setAtualizando(true);
    }

    try {
      const resultado =
        await consultarSegurancaCondominio();

      setSituacao(
        STATUS_CONDOMINIO[resultado.situacao]
          ? resultado.situacao
          : "normal"
      );

      setTelefoneGuarita(
        resultado.telefoneGuarita || ""
      );

      setPorteiroDoDia(
        resultado.porteiroDoDia || null
      );

      setAvisos(resultado.avisos || []);

      limparMensagem();
    } catch (erro) {
      notificar("erro", obterMensagemErro(erro));
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }

  useEffect(() => {
    carregarDados(false);
  }, []);

  /* =======================================================
     INDICADORES
  ======================================================= */

  const avisosAtivos = useMemo(
    () =>
      avisos.filter(
        (aviso) => aviso.status === "ativo"
      ),
    [avisos]
  );

  const avisosResolvidos = useMemo(
    () =>
      avisos.filter(
        (aviso) => aviso.status === "resolvido"
      ),
    [avisos]
  );

  const avisosExibidos = useMemo(() => {
    const lista = mostrarHistorico
      ? avisosResolvidos
      : avisosAtivos;

    const termo = busca.trim().toLowerCase();

    if (!termo) return lista;

    return lista.filter((aviso) =>
      [
        aviso.titulo,
        aviso.descricao,
        aviso.local,
        aviso.gravidade,
        aviso.criadoPorNome,
      ]
        .join(" ")
        .toLowerCase()
        .includes(termo)
    );
  }, [
    avisosAtivos,
    avisosResolvidos,
    mostrarHistorico,
    busca,
  ]);

  const configSituacao =
    STATUS_CONDOMINIO[situacao] ||
    STATUS_CONDOMINIO.normal;

  const IconeSituacao = configSituacao.icon;

  /* =======================================================
     SITUAÇÃO GERAL — SALVAR
  ======================================================= */

  async function atualizarSituacao(novaSituacao) {
    if (
      !STATUS_CONDOMINIO[novaSituacao] ||
      novaSituacao === situacao
    ) {
      return;
    }

    const situacaoAnterior = situacao;

    setSituacao(novaSituacao);
    setSalvandoSituacao(true);
    limparMensagem();

    try {
      await salvarSituacaoSegurancaCondominio({
        situacao: novaSituacao,
      });

      notificar(
        "sucesso",
        "Situação geral do condomínio atualizada com sucesso."
      );
    } catch (erro) {
      setSituacao(situacaoAnterior);

      notificar("erro", obterMensagemErro(erro));
    } finally {
      setSalvandoSituacao(false);
    }
  }

  /* =======================================================
     FORMULÁRIO DE AVISO
  ======================================================= */

  function atualizarCampoAviso(campo, valor) {
    setNovoAviso((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  function abrirModal() {
    limparMensagem();

    setNovoAviso({
      ...FORM_AVISO_INICIAL,
    });

    setModalAberto(true);
  }

  function fecharModal() {
    if (salvandoAviso) return;

    setModalAberto(false);

    setNovoAviso({
      ...FORM_AVISO_INICIAL,
    });
  }

  /* =======================================================
     REGISTRAR AVISO NO FIRESTORE
  ======================================================= */

  async function cadastrarAviso(event) {
    event.preventDefault();

    if (!novoAviso.titulo.trim()) {
      notificar("erro", "Informe o título da situação.");
      return;
    }

    if (!novoAviso.descricao.trim()) {
      notificar("erro", "Informe a descrição da situação.");
      return;
    }

    setSalvandoAviso(true);
    limparMensagem();

    try {
      const aviso =
        await salvarAvisoSegurancaCondominio({
          titulo: novoAviso.titulo,
          descricao: novoAviso.descricao,
          local: novoAviso.local,
          gravidade: novoAviso.gravidade,
        });

      setAvisos((anterior) => [
        aviso,
        ...anterior.filter(
          (item) => item.id !== aviso.id
        ),
      ]);

      setNovoAviso({
        ...FORM_AVISO_INICIAL,
      });

      setModalAberto(false);
      setMostrarHistorico(false);
      setBusca("");

      notificar(
        "sucesso",
        "Aviso de segurança registrado com sucesso."
      );
    } catch (erro) {
      notificar("erro", obterMensagemErro(erro));
    } finally {
      setSalvandoAviso(false);
    }
  }

  /* =======================================================
     RESOLVER OU REABRIR AVISO NO FIRESTORE
  ======================================================= */

  async function alterarStatusAviso(aviso, novoStatus) {
    if (!aviso?.id) return;

    setAvisoEmAtualizacao(aviso.id);
    limparMensagem();

    try {
      const atualizado =
        await atualizarStatusAvisoSeguranca({
          id: aviso.id,
          status: novoStatus,
        });

      setAvisos((anterior) =>
        anterior.map((item) =>
          item.id === atualizado.id
            ? {
                ...item,
                ...atualizado,
              }
            : item
        )
      );

      notificar(
        "sucesso",
        novoStatus === "resolvido"
          ? "Aviso marcado como resolvido."
          : "Aviso reaberto com sucesso."
      );
    } catch (erro) {
      notificar("erro", obterMensagemErro(erro));
    } finally {
      setAvisoEmAtualizacao("");
    }
  }

  /* =======================================================
     CARREGAMENTO INICIAL
  ======================================================= */

  if (carregando) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-white">
        <LoaderCircle
          size={34}
          className="animate-spin text-[#9BC5A0]"
        />

        <p className="text-sm text-white/60">
          Consultando informações de Segurança...
        </p>
      </div>
    );
  }

  /* =======================================================
     RENDERIZAÇÃO
  ======================================================= */

  return (
    <div className="min-h-screen w-full space-y-6 pb-10 text-white">

      {/* CABEÇALHO */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-white/50">
            <ShieldCheck size={16} />

            <span>Administração</span>

            <span>/</span>

            <span className="text-white/80">
              Segurança
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Segurança
          </h1>

          <p className="mt-1 text-sm text-white/60">
            Acompanhe a situação do condomínio, a portaria e os avisos de
            segurança.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => carregarDados(true)}
            disabled={atualizando}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white/75 transition hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={
                atualizando ? "animate-spin" : ""
              }
            />

            Atualizar
          </button>

          <button
            type="button"
            onClick={abrirModal}
            className={CLASSE_BOTAO}
          >
            <Plus size={18} />
            Registrar situação
          </button>
        </div>
      </div>

      {/* MENSAGEM */}

      <Mensagem
        tipo={mensagem.tipo}
        texto={mensagem.texto}
        aoFechar={limparMensagem}
      />

      {/* SITUAÇÃO GERAL */}

      <section className="rounded-2xl border border-white/15 bg-white/[0.08] p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${configSituacao.bg}`}
            >
              <IconeSituacao
                className={`h-7 w-7 ${configSituacao.color}`}
              />
            </div>

            <div>
              <p className="text-sm text-white/55">
                Situação geral do condomínio
              </p>

              <h2
                className={`mt-1 text-xl font-semibold ${configSituacao.color}`}
              >
                {configSituacao.label}
              </h2>

              <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/60">
                {configSituacao.descricao}
              </p>
            </div>
          </div>

          <div className="w-full lg:max-w-xs">
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-white/45">
              Atualizar situação
            </label>

            <div className="relative">
              <select
                value={situacao}
                disabled={salvandoSituacao}
                onChange={(event) =>
                  atualizarSituacao(event.target.value)
                }
                className="w-full appearance-none rounded-xl border border-white/15 bg-[#26342b]/90 px-4 py-3 pr-10 text-sm text-white outline-none transition focus:border-[#9BC5A0] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="normal">
                  Situação normal
                </option>

                <option value="atencao">
                  Atenção
                </option>

                <option value="interdicao">
                  Interdição
                </option>
              </select>

              <ChevronDown
                size={17}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/50"
              />
            </div>

            <p className="mt-2 flex items-center gap-2 text-xs text-white/40">
              {salvandoSituacao ? (
                <>
                  <LoaderCircle
                    size={13}
                    className="animate-spin"
                  />

                  Salvando situação...
                </>
              ) : (
                "Alteração salva no condomínio."
              )}
            </p>
          </div>
        </div>
      </section>

      {/* INDICADORES */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {/* PORTARIA */}

        <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-400/10">
              <ShieldCheck
                className="text-emerald-300"
                size={21}
              />
            </div>

            <span className="text-xs text-white/40">
              Portaria
            </span>
          </div>

          <h3 className="mt-4 text-2xl font-semibold">
            24 horas
          </h3>

          <p className="mt-1 text-sm text-white/55">
            Atendimento permanente na guarita
          </p>
        </div>

        {/* AVISOS ATIVOS */}

        <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/10">
              <AlertTriangle
                className="text-amber-300"
                size={21}
              />
            </div>

            <span className="text-xs text-white/40">
              Acompanhamento
            </span>
          </div>

          <h3 className="mt-4 text-2xl font-semibold">
            {avisosAtivos.length}
          </h3>

          <p className="mt-1 text-sm text-white/55">
            {avisosAtivos.length === 1
              ? "Aviso de segurança ativo"
              : "Avisos de segurança ativos"}
          </p>
        </div>

        {/* AVISOS RESOLVIDOS */}

        <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-xl sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-400/10">
              <History
                className="text-sky-300"
                size={21}
              />
            </div>

            <span className="text-xs text-white/40">
              Registros
            </span>
          </div>

          <h3 className="mt-4 text-2xl font-semibold">
            {avisosResolvidos.length}
          </h3>

          <p className="mt-1 text-sm text-white/55">
            Situações já resolvidas
          </p>
        </div>
      </section>

      {/* PORTARIA E PORTEIRO */}

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">

        {/* PORTARIA 24H */}

        <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-xl sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6F9272]/20">
              <Building2
                size={21}
                className="text-[#B5D4B8]"
              />
            </div>

            <div>
              <h2 className="font-semibold">
                Portaria 24 horas
              </h2>

              <p className="text-xs text-white/50">
                Informações da guarita
              </p>
            </div>

            <span className="ml-auto rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
              24h
            </span>
          </div>

          <div className="mt-6 rounded-xl border border-white/10 bg-black/10 p-4">
            <div className="flex items-center gap-3">
              <Phone
                size={19}
                className="text-white/55"
              />

              <div className="min-w-0 flex-1">
                <p className="text-xs text-white/45">
                  Telefone da guarita
                </p>

                {formatarTelefone(telefoneGuarita) ? (
                  <a
                    href={`tel:${telefoneGuarita.replace(/\D/g, "")}`}
                    className="mt-1 inline-block text-sm font-medium text-white/85 transition hover:text-[#B5D4B8]"
                  >
                    {telefoneGuarita}
                  </a>
                ) : (
                  <p className="mt-1 text-sm font-medium text-white/55">
                    Telefone ainda não informado
                  </p>
                )}
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-white/40">
            O telefone e os dados da portaria são configurados na página
            Conta.
          </p>
        </div>

        {/* PORTEIRO DO DIA */}

        <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-xl sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-400/10">
              <UserRound
                size={21}
                className="text-sky-300"
              />
            </div>

            <div>
              <h2 className="font-semibold">
                Porteiro do plantão
              </h2>

              <p className="text-xs text-white/50">
                Responsável conforme a escala cadastrada
              </p>
            </div>
          </div>

          {porteiroDoDia ? (
            <div className="mt-5 rounded-xl border border-white/10 bg-black/10 p-4">
              <div className="flex items-center gap-4">
                {porteiroDoDia.fotoUrl ? (
                  <img
                    src={porteiroDoDia.fotoUrl}
                    alt={porteiroDoDia.nome || "Porteiro"}
                    className="h-16 w-16 shrink-0 rounded-full border border-white/10 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/10">
                    <UserRound
                      size={26}
                      className="text-white/60"
                    />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white/90">
                    {porteiroDoDia.nome}
                  </p>

                  <p className="mt-1 flex items-center gap-1.5 text-sm text-white/55">
                    <Clock size={14} />

                    {porteiroDoDia.horario ||
                      "Horário não informado"}
                  </p>

                  {porteiroDoDia.telefone && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-white/45">
                      <Phone size={13} />

                      {porteiroDoDia.telefone}
                    </p>
                  )}
                </div>
              </div>

              {porteiroDoDia.substituido && (
                <div className="mt-4 rounded-lg border border-sky-300/15 bg-sky-400/[0.07] p-3">
                  <p className="text-xs leading-relaxed text-sky-100/80">
                    <ArrowUpRight
                      size={14}
                      className="mr-1 inline"
                    />

                    Substituição de plantão registrada.

                    {porteiroDoDia.porteiroOriginalNome
                      ? ` Porteiro original: ${porteiroDoDia.porteiroOriginalNome}.`
                      : ""}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-black/10 px-4 py-6 text-center">
              <CalendarDays
                size={25}
                className="text-white/35"
              />

              <p className="mt-3 text-sm font-medium text-white/75">
                Nenhum porteiro identificado neste horário
              </p>

              <p className="mt-1 max-w-xs text-xs leading-relaxed text-white/45">
                Confira as escalas cadastradas na página Conta e verifique
                se existe um porteiro ativo para o dia e horário atual.
              </p>
            </div>
          )}

          <p className="mt-4 text-xs leading-relaxed text-white/40">
            O responsável pelo plantão é identificado automaticamente
            considerando a escala e as substituições registradas em Conta.
          </p>
        </div>
      </section>

      {/* AVISOS DE SEGURANÇA */}

      <section className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardList
                size={20}
                className="text-[#B5D4B8]"
              />

              <h2 className="text-lg font-semibold">
                Avisos de segurança
              </h2>
            </div>

            <p className="mt-1 text-sm text-white/50">
              Interdições, manutenções e situações que exigem atenção.
            </p>
          </div>

          <button
            type="button"
            onClick={abrirModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm text-white/80 transition hover:bg-white/10"
          >
            <Plus size={17} />
            Novo aviso
          </button>
        </div>

        {/* FILTROS */}

        <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex rounded-xl border border-white/10 bg-black/10 p-1">
            <button
              type="button"
              onClick={() => {
                setMostrarHistorico(false);
                setBusca("");
              }}
              className={`rounded-lg px-4 py-2 text-sm transition ${
                !mostrarHistorico
                  ? "bg-[#6F9272] font-medium text-white"
                  : "text-white/55 hover:text-white"
              }`}
            >
              Ativos ({avisosAtivos.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setMostrarHistorico(true);
                setBusca("");
              }}
              className={`rounded-lg px-4 py-2 text-sm transition ${
                mostrarHistorico
                  ? "bg-[#6F9272] font-medium text-white"
                  : "text-white/55 hover:text-white"
              }`}
            >
              Histórico ({avisosResolvidos.length})
            </button>
          </div>

          <div className="relative w-full md:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
            />

            <input
              type="text"
              value={busca}
              onChange={(event) =>
                setBusca(event.target.value)
              }
              placeholder="Buscar aviso..."
              className="w-full rounded-xl border border-white/10 bg-black/10 py-2.5 pl-10 pr-4 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#9BC5A0]/60"
            />
          </div>
        </div>

        {/* LISTA DE AVISOS */}

        <div className="mt-5 space-y-3">
          {avisosExibidos.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 px-5 py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.06]">
                {mostrarHistorico ? (
                  <History
                    size={25}
                    className="text-white/35"
                  />
                ) : (
                  <ShieldCheck
                    size={25}
                    className="text-emerald-300/70"
                  />
                )}
              </div>

              <h3 className="mt-4 font-medium text-white/80">
                {busca
                  ? "Nenhum aviso encontrado"
                  : mostrarHistorico
                    ? "Nenhuma situação resolvida"
                    : "Nenhum aviso ativo"}
              </h3>

              <p className="mt-1 max-w-sm text-sm text-white/45">
                {busca
                  ? "Tente buscar por outro termo."
                  : mostrarHistorico
                    ? "As situações resolvidas aparecerão aqui."
                    : "Quando houver uma situação que precise de atenção, registre um novo aviso."}
              </p>

              {!mostrarHistorico && !busca && (
                <button
                  type="button"
                  onClick={abrirModal}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#B5D4B8] transition hover:text-white"
                >
                  <Plus size={16} />
                  Registrar primeira situação
                </button>
              )}
            </div>
          ) : (
            avisosExibidos.map((aviso) => {
              const gravidade =
                GRAVIDADES[aviso.gravidade] ||
                GRAVIDADES.atencao;

              const atualizandoAviso =
                avisoEmAtualizacao === aviso.id;

              return (
                <article
                  key={aviso.id}
                  className="rounded-xl border border-white/10 bg-black/[0.10] p-4 transition hover:bg-black/[0.15] sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.06]">
                      {aviso.gravidade === "interdicao" ? (
                        <ShieldAlert
                          size={21}
                          className="text-red-300"
                        />
                      ) : aviso.gravidade === "atencao" ? (
                        <AlertTriangle
                          size={21}
                          className="text-amber-300"
                        />
                      ) : (
                        <Info
                          size={21}
                          className="text-sky-300"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-white/90">
                          {aviso.titulo}
                        </h3>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${gravidade.bg} ${gravidade.color}`}
                        >
                          {gravidade.label}
                        </span>

                        {aviso.status === "resolvido" && (
                          <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                            Resolvido
                          </span>
                        )}
                      </div>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/65">
                        {aviso.descricao}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/40">
                        {aviso.local && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin size={13} />
                            {aviso.local}
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1.5">
                          <Clock size={13} />
                          {formatarDataHora(aviso.criadoEm)}
                        </span>

                        {aviso.criadoPorNome && (
                          <span>
                            Registrado por {aviso.criadoPorNome}
                          </span>
                        )}
                      </div>

                      {aviso.resolvidoEm && (
                        <p className="mt-2 text-xs text-emerald-300/70">
                          Resolvido em{" "}
                          {formatarDataHora(aviso.resolvidoEm)}

                          {aviso.resolvidoPorNome
                            ? ` por ${aviso.resolvidoPorNome}`
                            : ""}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center sm:justify-end">
                      {aviso.status === "ativo" ? (
                        <button
                          type="button"
                          disabled={atualizandoAviso}
                          onClick={() =>
                            alterarStatusAviso(
                              aviso,
                              "resolvido"
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/20 px-3 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {atualizandoAviso ? (
                            <LoaderCircle
                              size={15}
                              className="animate-spin"
                            />
                          ) : (
                            <CheckCircle2 size={15} />
                          )}

                          Marcar resolvido
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={atualizandoAviso}
                          onClick={() =>
                            alterarStatusAviso(
                              aviso,
                              "ativo"
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs text-white/65 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {atualizandoAviso ? (
                            <LoaderCircle
                              size={15}
                              className="animate-spin"
                            />
                          ) : (
                            <ArrowUpRight size={14} />
                          )}

                          Reabrir aviso
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* INFORMAÇÃO SOBRE A PÁGINA */}

      <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
        <Info
          size={18}
          className="mt-0.5 shrink-0 text-[#B5D4B8]"
        />

        <p className="text-xs leading-relaxed text-white/50">
          Esta área é destinada ao acompanhamento de situações relacionadas
          à segurança e ao funcionamento do condomínio. Os avisos registrados
          aqui não substituem os comunicados gerais enviados aos moradores.
          A situação geral, os avisos e o porteiro do plantão são consultados
          no serviço do condomínio.
        </p>
      </div>

      {/* ===================================================
          MODAL DE NOVO AVISO
      =================================================== */}

      {modalAberto && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              fecharModal();
            }
          }}
        >
          <div className="my-auto w-full max-w-xl rounded-2xl border border-white/15 bg-[#26342b] p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6F9272]/20">
                    <ShieldAlert
                      size={20}
                      className="text-[#B5D4B8]"
                    />
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold">
                      Registrar situação
                    </h2>

                    <p className="text-xs text-white/50">
                      Novo aviso de segurança
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={fecharModal}
                disabled={salvandoAviso}
                className="rounded-lg p-2 text-white/50 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={cadastrarAviso}
              className="mt-6 space-y-4"
            >
              <Campo label="Título da situação *">
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={novoAviso.titulo}
                  onChange={(event) =>
                    atualizarCampoAviso(
                      "titulo",
                      event.target.value
                    )
                  }
                  placeholder="Ex.: Elevador do bloco 3 interditado"
                  className={CLASSE_INPUT}
                />
              </Campo>

              <Campo label="Descrição *">
                <textarea
                  required
                  rows={4}
                  maxLength={1000}
                  value={novoAviso.descricao}
                  onChange={(event) =>
                    atualizarCampoAviso(
                      "descricao",
                      event.target.value
                    )
                  }
                  placeholder="Descreva a situação e as orientações necessárias..."
                  className={`${CLASSE_INPUT} resize-y`}
                />
              </Campo>

              <Campo label="Local da situação">
                <input
                  type="text"
                  maxLength={150}
                  value={novoAviso.local}
                  onChange={(event) =>
                    atualizarCampoAviso(
                      "local",
                      event.target.value
                    )
                  }
                  placeholder="Ex.: Bloco 3, elevador social"
                  className={CLASSE_INPUT}
                />
              </Campo>

              <Campo label="Classificação">
                <div className="relative">
                  <select
                    value={novoAviso.gravidade}
                    onChange={(event) =>
                      atualizarCampoAviso(
                        "gravidade",
                        event.target.value
                      )
                    }
                    className={`${CLASSE_INPUT} appearance-none pr-10`}
                  >
                    <option
                      value="informativo"
                      className="bg-[#26342b]"
                    >
                      Informativo
                    </option>

                    <option
                      value="atencao"
                      className="bg-[#26342b]"
                    >
                      Atenção
                    </option>

                    <option
                      value="interdicao"
                      className="bg-[#26342b]"
                    >
                      Interdição
                    </option>
                  </select>

                  <ChevronDown
                    size={17}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/50"
                  />
                </div>
              </Campo>

              <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={fecharModal}
                  disabled={salvandoAviso}
                  className="rounded-xl border border-white/15 px-5 py-3 text-sm text-white/70 transition hover:bg-white/10 disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={salvandoAviso}
                  className={CLASSE_BOTAO}
                >
                  {salvandoAviso ? (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={17} />
                  )}

                  Registrar aviso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminSeguranca;
