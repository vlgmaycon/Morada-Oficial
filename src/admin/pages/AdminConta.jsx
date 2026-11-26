
import React, { useEffect, useMemo, useState } from "react";

import {
  Users,
  UserRound,
  UserRoundPlus,
  Phone,
  Clock3,
  CalendarDays,
  Plus,
  Pencil,
  UserX,
  RefreshCw,
  Save,
  X,
  Trash2,
  ArrowLeftRight,
  History,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Building2,
  ShieldCheck,
  ClipboardList,
  CalendarClock,
} from "lucide-react";

import {
  consultarContaCondominio,
  salvarPorteiroCondominio,
  inativarPorteiroCondominio,
  salvarConfiguracaoPortariaCondominio,
  substituirPorteiroPlantao,
  cancelarSubstituicaoPlantao,
} from "@/auth/moradaApi";

/* =========================================================
   CONSTANTES
========================================================= */

const DIAS_SEMANA = [
  { valor: 0, nome: "Domingo" },
  { valor: 1, nome: "Segunda-feira" },
  { valor: 2, nome: "Terça-feira" },
  { valor: 3, nome: "Quarta-feira" },
  { valor: 4, nome: "Quinta-feira" },
  { valor: 5, nome: "Sexta-feira" },
  { valor: 6, nome: "Sábado" },
];

const FUSO_PADRAO = "America/Sao_Paulo";

const CLASSE_INPUT =
  "w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 transition focus:border-[#9BC5A0]";

const CLASSE_SELECT =
  "w-full appearance-none rounded-xl border border-white/15 bg-[#26342b] px-4 py-3 text-sm text-white outline-none transition focus:border-[#9BC5A0]";

const CLASSE_BOTAO_PRIMARIO =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#6F9272] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#5C7D60] disabled:cursor-not-allowed disabled:opacity-50";

const CLASSE_BOTAO_SECUNDARIO =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm text-white/75 transition hover:bg-white/10";

/* =========================================================
   FUNÇÕES AUXILIARES
========================================================= */

function obterDataAtual() {
  const hoje = new Date();

  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function obterDiaSemana(data) {
  if (!data) return -1;

  return new Date(`${data}T12:00:00.000Z`).getUTCDay();
}

function formatarData(data) {
  if (!data) return "Data não informada";

  const partes = String(data).split("-");

  if (partes.length !== 3) return data;

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function formatarDataHora(data) {
  if (!data) return "Não informado";

  const valor = new Date(data);

  if (Number.isNaN(valor.getTime())) {
    return "Não informado";
  }

  return valor.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function obterNomeDia(dia) {
  return (
    DIAS_SEMANA.find(
      (item) => item.valor === Number(dia)
    )?.nome || "Dia não informado"
  );
}

function gerarIdTemporario() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function obterMensagemErro(erro) {
  return (
    erro?.message ||
    "Não foi possível concluir a operação. Tente novamente."
  );
}

function ordenarEscalas(escala) {
  return [...(escala || [])].sort(
    (a, b) =>
      Number(a.diaSemana) - Number(b.diaSemana) ||
      String(a.inicio).localeCompare(String(b.inicio))
  );
}

function Campo({ label, children, descricao }) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="text-sm font-medium text-white/75">
        {label}
      </span>

      {children}

      {descricao && (
        <span className="text-xs leading-relaxed text-white/40">
          {descricao}
        </span>
      )}
    </label>
  );
}

/* =========================================================
   COMPONENTES VISUAIS
========================================================= */

function CardResumo({
  titulo,
  quantidade,
  descricao,
  icone: Icone,
  cor = "text-white",
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-white/60">
            {titulo}
          </p>

          <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
            {quantidade}
          </p>

          <p className="mt-1 text-xs text-white/40">
            {descricao}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.07] p-3">
          <Icone size={21} className={cor} />
        </div>
      </div>
    </div>
  );
}

function StatusPill({ ativo }) {
  return ativo ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
      <CheckCircle2 size={13} />
      Ativo
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white/50">
      <UserX size={13} />
      Inativo
    </span>
  );
}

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
        className="shrink-0 rounded-lg p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
        aria-label="Fechar mensagem"
      >
        <X size={17} />
      </button>
    </div>
  );
}

/* =========================================================
   FORMULÁRIO INICIAL DO PORTEIRO
========================================================= */

const FORM_PORTEIRO_INICIAL = {
  id: "",
  nome: "",
  telefone: "",
  fotoUrl: "",
  escalaSemanal: [],
};

/* =========================================================
   PÁGINA CONTA
========================================================= */

function AdminConta() {
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);

  const [salvandoPorteiro, setSalvandoPorteiro] = useState(false);
  const [salvandoGuarita, setSalvandoGuarita] = useState(false);
  const [salvandoSubstituicao, setSalvandoSubstituicao] = useState(false);

  const [porteiros, setPorteiros] = useState([]);
  const [substituicoes, setSubstituicoes] = useState([]);

  const [telefoneGuarita, setTelefoneGuarita] = useState("");
  const [timezone, setTimezone] = useState(FUSO_PADRAO);

  const [modalPorteiroAberto, setModalPorteiroAberto] = useState(false);

  const [formPorteiro, setFormPorteiro] = useState(
    FORM_PORTEIRO_INICIAL
  );

  const [mostrarHistorico, setMostrarHistorico] = useState(false);

  const [formSubstituicao, setFormSubstituicao] = useState({
    data: obterDataAtual(),
    porteiroOriginalId: "",
    porteiroSubstitutoId: "",
    turnoSelecionado: "",
    motivo: "",
  });

  const [mensagem, setMensagem] = useState({
    tipo: "",
    texto: "",
  });

  /* =======================================================
     NOTIFICAÇÕES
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
     CONSULTAR DADOS DA CONTA
  ======================================================= */

  async function carregarDados(mostrarIndicador = true) {
    if (mostrarIndicador) {
      setAtualizando(true);
    }

    try {
      const resultado = await consultarContaCondominio();

      setPorteiros(resultado.porteiros || []);
      setSubstituicoes(resultado.substituicoes || []);

      setTelefoneGuarita(resultado.telefoneGuarita || "");

      setTimezone(
        resultado.timezone || FUSO_PADRAO
      );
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

  const porteirosAtivos = useMemo(
    () =>
      porteiros.filter(
        (porteiro) => porteiro.ativo !== false
      ),
    [porteiros]
  );

  const porteirosInativos = useMemo(
    () =>
      porteiros.filter(
        (porteiro) => porteiro.ativo === false
      ),
    [porteiros]
  );

  const substituicoesAtivas = useMemo(
    () =>
      substituicoes.filter(
        (item) => item.status === "ativa"
      ),
    [substituicoes]
  );

  const substituicoesExibidas = useMemo(() => {
    if (mostrarHistorico) {
      return substituicoes;
    }

    return substituicoesAtivas;
  }, [
    mostrarHistorico,
    substituicoes,
    substituicoesAtivas,
  ]);

  /* =======================================================
     PORTEIROS — MODAL E EDIÇÃO
  ======================================================= */

  function abrirNovoPorteiro() {
    limparMensagem();

    setFormPorteiro({
      ...FORM_PORTEIRO_INICIAL,
      escalaSemanal: [],
    });

    setModalPorteiroAberto(true);
  }

  function editarPorteiro(porteiro) {
    limparMensagem();

    setFormPorteiro({
      id: porteiro.id,
      nome: porteiro.nome || "",
      telefone: porteiro.telefone || "",
      fotoUrl: porteiro.fotoUrl || "",

      escalaSemanal: ordenarEscalas(
        porteiro.escalaSemanal || []
      ).map((item) => ({
        chave: gerarIdTemporario(),
        diaSemana: Number(item.diaSemana),
        inicio: item.inicio || "08:00",
        fim: item.fim || "17:00",
      })),
    });

    setModalPorteiroAberto(true);
  }

  function fecharModalPorteiro() {
    if (salvandoPorteiro) return;

    setModalPorteiroAberto(false);

    setFormPorteiro({
      ...FORM_PORTEIRO_INICIAL,
      escalaSemanal: [],
    });
  }

  function atualizarCampoPorteiro(campo, valor) {
    setFormPorteiro((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  function adicionarTurno() {
    setFormPorteiro((anterior) => ({
      ...anterior,

      escalaSemanal: [
        ...anterior.escalaSemanal,
        {
          chave: gerarIdTemporario(),
          diaSemana: 1,
          inicio: "08:00",
          fim: "17:00",
        },
      ],
    }));
  }

  function atualizarTurno(chave, campo, valor) {
    setFormPorteiro((anterior) => ({
      ...anterior,

      escalaSemanal: anterior.escalaSemanal.map(
        (turno) =>
          turno.chave === chave
            ? {
                ...turno,
                [campo]:
                  campo === "diaSemana"
                    ? Number(valor)
                    : valor,
              }
            : turno
      ),
    }));
  }

  function removerTurno(chave) {
    setFormPorteiro((anterior) => ({
      ...anterior,

      escalaSemanal: anterior.escalaSemanal.filter(
        (turno) => turno.chave !== chave
      ),
    }));
  }

  async function salvarPorteiro(event) {
    event.preventDefault();

    if (!formPorteiro.nome.trim()) {
      notificar("erro", "Informe o nome do porteiro.");
      return;
    }

    const escalaSemanal = formPorteiro.escalaSemanal.map(
      ({ diaSemana, inicio, fim }) => ({
        diaSemana: Number(diaSemana),
        inicio,
        fim,
      })
    );

    setSalvandoPorteiro(true);
    limparMensagem();

    try {
      await salvarPorteiroCondominio({
        id: formPorteiro.id || undefined,
        nome: formPorteiro.nome,
        telefone: formPorteiro.telefone,
        fotoUrl: formPorteiro.fotoUrl,
        escalaSemanal,
      });

      setModalPorteiroAberto(false);

      setFormPorteiro({
        ...FORM_PORTEIRO_INICIAL,
        escalaSemanal: [],
      });

      await carregarDados(false);

      notificar(
        "sucesso",
        formPorteiro.id
          ? "Dados do porteiro atualizados com sucesso."
          : "Porteiro cadastrado com sucesso."
      );
    } catch (erro) {
      notificar("erro", obterMensagemErro(erro));
    } finally {
      setSalvandoPorteiro(false);
    }
  }

  /* =======================================================
     PORTEIROS — INATIVAÇÃO
  ======================================================= */

  async function inativarPorteiro(porteiro) {
    const confirmar = window.confirm(
      `Deseja realmente inativar o porteiro ${porteiro.nome}?\n\nO cadastro e o histórico serão preservados.`
    );

    if (!confirmar) return;

    limparMensagem();

    try {
      await inativarPorteiroCondominio({
        id: porteiro.id,
      });

      await carregarDados(false);

      notificar(
        "sucesso",
        `${porteiro.nome} foi inativado. O cadastro permanece preservado.`
      );
    } catch (erro) {
      notificar("erro", obterMensagemErro(erro));
    }
  }

  /* =======================================================
     CONFIGURAÇÃO DA GUARITA
  ======================================================= */

  async function salvarGuarita(event) {
    event.preventDefault();

    setSalvandoGuarita(true);
    limparMensagem();

    try {
      await salvarConfiguracaoPortariaCondominio({
        telefoneGuarita,
        timezone,
      });

      await carregarDados(false);

      notificar(
        "sucesso",
        "Telefone e configuração da guarita atualizados com sucesso."
      );
    } catch (erro) {
      notificar("erro", obterMensagemErro(erro));
    } finally {
      setSalvandoGuarita(false);
    }
  }

  /* =======================================================
     SUBSTITUIÇÕES — TURNOS DISPONÍVEIS
  ======================================================= */

  const diaSubstituicao = useMemo(
    () => obterDiaSemana(formSubstituicao.data),
    [formSubstituicao.data]
  );

  const porteiroOriginalSelecionado = useMemo(
    () =>
      porteirosAtivos.find(
        (porteiro) =>
          porteiro.id ===
          formSubstituicao.porteiroOriginalId
      ) || null,
    [
      porteirosAtivos,
      formSubstituicao.porteiroOriginalId,
    ]
  );

  const turnosDisponiveis = useMemo(() => {
    if (!porteiroOriginalSelecionado) return [];

    return ordenarEscalas(
      porteiroOriginalSelecionado.escalaSemanal || []
    ).filter(
      (turno) =>
        Number(turno.diaSemana) === diaSubstituicao
    );
  }, [
    porteiroOriginalSelecionado,
    diaSubstituicao,
  ]);

  const porteirosSubstitutos = useMemo(
    () =>
      porteirosAtivos.filter(
        (porteiro) =>
          porteiro.id !==
          formSubstituicao.porteiroOriginalId
      ),
    [
      porteirosAtivos,
      formSubstituicao.porteiroOriginalId,
    ]
  );

  function atualizarCampoSubstituicao(campo, valor) {
    setFormSubstituicao((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  function alterarDataSubstituicao(valor) {
    setFormSubstituicao((anterior) => ({
      ...anterior,
      data: valor,
      turnoSelecionado: "",
      porteiroOriginalId: "",
      porteiroSubstitutoId: "",
    }));
  }

  function alterarPorteiroOriginal(valor) {
    setFormSubstituicao((anterior) => ({
      ...anterior,
      porteiroOriginalId: valor,
      turnoSelecionado: "",
      porteiroSubstitutoId: "",
    }));
  }

  /* =======================================================
     SUBSTITUIÇÕES — SALVAR
  ======================================================= */

  async function salvarSubstituicao(event) {
    event.preventDefault();

    if (!formSubstituicao.data) {
      notificar("erro", "Selecione a data do plantão.");
      return;
    }

    if (!formSubstituicao.porteiroOriginalId) {
      notificar("erro", "Selecione o porteiro original.");
      return;
    }

    if (!formSubstituicao.porteiroSubstitutoId) {
      notificar("erro", "Selecione o porteiro substituto.");
      return;
    }

    if (!formSubstituicao.turnoSelecionado) {
      notificar("erro", "Selecione o horário do plantão.");
      return;
    }

    if (!formSubstituicao.motivo.trim()) {
      notificar("erro", "Informe o motivo da substituição.");
      return;
    }

    const [inicio, fim] =
      formSubstituicao.turnoSelecionado.split("|");

    setSalvandoSubstituicao(true);
    limparMensagem();

    try {
      await substituirPorteiroPlantao({
        data: formSubstituicao.data,
        porteiroOriginalId:
          formSubstituicao.porteiroOriginalId,
        porteiroSubstitutoId:
          formSubstituicao.porteiroSubstitutoId,
        inicio,
        fim,
        motivo: formSubstituicao.motivo,
      });

      setFormSubstituicao({
        data: obterDataAtual(),
        porteiroOriginalId: "",
        porteiroSubstitutoId: "",
        turnoSelecionado: "",
        motivo: "",
      });

      await carregarDados(false);

      notificar(
        "sucesso",
        "Substituição de plantão registrada com sucesso."
      );
    } catch (erro) {
      notificar("erro", obterMensagemErro(erro));
    } finally {
      setSalvandoSubstituicao(false);
    }
  }

  /* =======================================================
     SUBSTITUIÇÕES — CANCELAR
  ======================================================= */

  async function cancelarSubstituicao(item) {
    const confirmar = window.confirm(
      `Deseja cancelar a substituição do plantão de ${item.porteiroOriginalNome} para ${item.porteiroSubstitutoNome}?`
    );

    if (!confirmar) return;

    limparMensagem();

    try {
      await cancelarSubstituicaoPlantao({
        id: item.id,
      });

      await carregarDados(false);

      notificar(
        "sucesso",
        "Substituição cancelada. A escala original foi preservada."
      );
    } catch (erro) {
      notificar("erro", obterMensagemErro(erro));
    }
  }

  /* =======================================================
     ESTADO DE CARREGAMENTO
  ======================================================= */

  if (carregando) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-white">
        <LoaderCircle
          size={34}
          className="animate-spin text-[#9BC5A0]"
        />

        <p className="text-sm text-white/60">
          Carregando dados da Conta...
        </p>
      </div>
    );
  }

  /* =======================================================
     RENDERIZAÇÃO
  ======================================================= */

  return (
    <div className="min-h-screen w-full space-y-6 pb-10 text-white">

      {/* ===================================================
          CABEÇALHO
      =================================================== */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-white/50">
            <Building2 size={16} />

            <span>Administração</span>

            <span>/</span>

            <span className="text-white/80">
              Conta
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Conta
          </h1>

          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-white/60">
            Gerencie a equipe da portaria, as escalas de trabalho,
            o telefone da guarita e as substituições de plantão.
          </p>
        </div>

        <button
          type="button"
          onClick={() => carregarDados(true)}
          disabled={atualizando}
          className={CLASSE_BOTAO_SECUNDARIO}
        >
          <RefreshCw
            size={17}
            className={
              atualizando ? "animate-spin" : ""
            }
          />

          Atualizar dados
        </button>
      </div>

      {/* ===================================================
          MENSAGEM
      =================================================== */}

      <Mensagem
        tipo={mensagem.tipo}
        texto={mensagem.texto}
        aoFechar={limparMensagem}
      />

      {/* ===================================================
          INDICADORES
      =================================================== */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <CardResumo
          titulo="Porteiros cadastrados"
          quantidade={porteiros.length}
          descricao="Equipe registrada no condomínio"
          icone={Users}
          cor="text-[#B5D4B8]"
        />

        <CardResumo
          titulo="Contas ativas na equipe"
          quantidade={porteirosAtivos.length}
          descricao="Porteiros aptos para escala"
          icone={UserRound}
          cor="text-emerald-300"
        />

        <CardResumo
          titulo="Substituições ativas"
          quantidade={substituicoesAtivas.length}
          descricao="Plantões com substituição registrada"
          icone={ArrowLeftRight}
          cor="text-sky-300"
        />
      </section>

      {/* ===================================================
          CONFIGURAÇÕES DA GUARITA
      =================================================== */}

      <section className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6F9272]/20">
            <Phone
              size={21}
              className="text-[#B5D4B8]"
            />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Telefone e configurações da guarita
            </h2>

            <p className="mt-1 text-sm text-white/50">
              Dados utilizados na identificação e no contato com a portaria.
            </p>
          </div>
        </div>

        <form
          onSubmit={salvarGuarita}
          className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          <Campo
            label="Telefone da guarita"
            descricao="Informe o número utilizado para contato com a portaria."
          >
            <input
              type="tel"
              value={telefoneGuarita}
              onChange={(event) =>
                setTelefoneGuarita(event.target.value)
              }
              placeholder="(31) 3333-3333"
              maxLength={40}
              className={CLASSE_INPUT}
            />
          </Campo>

          <Campo
            label="Fuso horário do condomínio"
            descricao="Utilizado para identificar corretamente os plantões."
          >
            <input
              type="text"
              value={timezone}
              readOnly
              className={`${CLASSE_INPUT} cursor-not-allowed text-white/55`}
            />
          </Campo>

          <div className="flex justify-end md:col-span-2">
            <button
              type="submit"
              disabled={salvandoGuarita}
              className={CLASSE_BOTAO_PRIMARIO}
            >
              {salvandoGuarita ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Save size={17} />
              )}

              Salvar dados da guarita
            </button>
          </div>
        </form>
      </section>

      {/* ===================================================
          EQUIPE DE PORTEIROS
      =================================================== */}

      <section className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6F9272]/20">
              <Users
                size={21}
                className="text-[#B5D4B8]"
              />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Equipe de porteiros
              </h2>

              <p className="text-sm text-white/50">
                Cadastro, dados de contato e escalas semanais.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={abrirNovoPorteiro}
            className={CLASSE_BOTAO_PRIMARIO}
          >
            <UserRoundPlus size={18} />
            Cadastrar porteiro
          </button>
        </div>

        {/* LISTA DE PORTEIROS */}

        <div className="mt-6 space-y-3">
          {porteiros.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 px-5 py-12 text-center">
              <Users
                size={30}
                className="text-white/35"
              />

              <h3 className="mt-4 font-medium text-white/80">
                Nenhum porteiro cadastrado
              </h3>

              <p className="mt-1 max-w-sm text-sm text-white/45">
                Cadastre os integrantes da equipe de portaria
                para configurar as escalas de trabalho.
              </p>

              <button
                type="button"
                onClick={abrirNovoPorteiro}
                className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#B5D4B8] transition hover:text-white"
              >
                <Plus size={16} />
                Cadastrar primeiro porteiro
              </button>
            </div>
          ) : (
            porteiros.map((porteiro) => {
              const escala = ordenarEscalas(
                porteiro.escalaSemanal || []
              );

              return (
                <article
                  key={porteiro.id}
                  className="rounded-xl border border-white/10 bg-black/[0.10] p-4 transition hover:bg-black/[0.15] sm:p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      {porteiro.fotoUrl ? (
                        <img
                          src={porteiro.fotoUrl}
                          alt={porteiro.nome}
                          className="h-14 w-14 shrink-0 rounded-full border border-white/15 object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.07]">
                          <UserRound
                            size={25}
                            className="text-white/55"
                          />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-white/90">
                            {porteiro.nome}
                          </h3>

                          <StatusPill
                            ativo={porteiro.ativo !== false}
                          />
                        </div>

                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/45">
                          {porteiro.telefone && (
                            <span className="inline-flex items-center gap-1.5">
                              <Phone size={13} />
                              {porteiro.telefone}
                            </span>
                          )}

                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays size={13} />
                            {escala.length}{" "}
                            {escala.length === 1
                              ? "turno cadastrado"
                              : "turnos cadastrados"}
                          </span>
                        </div>

                        {escala.length > 0 ? (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {escala.map((turno, indice) => (
                              <span
                                key={`${porteiro.id}-${indice}`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-white/65"
                              >
                                <Clock3
                                  size={13}
                                  className="text-[#B5D4B8]"
                                />

                                {obterNomeDia(turno.diaSemana)}

                                <span className="text-white/30">
                                  |
                                </span>

                                {turno.inicio} – {turno.fim}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-3 text-xs text-amber-200/70">
                            Nenhum horário cadastrado para este porteiro.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      <button
                        type="button"
                        onClick={() => editarPorteiro(porteiro)}
                        className={CLASSE_BOTAO_SECUNDARIO}
                      >
                        <Pencil size={15} />
                        Editar
                      </button>

                      {porteiro.ativo !== false && (
                        <button
                          type="button"
                          onClick={() =>
                            inativarPorteiro(porteiro)
                          }
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-300/20 px-4 py-2.5 text-sm text-rose-200/80 transition hover:bg-rose-400/10"
                        >
                          <UserX size={15} />
                          Inativar
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {porteirosInativos.length > 0 && (
          <p className="mt-4 text-xs leading-relaxed text-white/40">
            Os cadastros inativos permanecem preservados no histórico.
            Atualmente, não há uma operação de reativação de porteiros
            disponível nesta integração.
          </p>
        )}
      </section>

      {/* ===================================================
          SUBSTITUIÇÕES DE PLANTÃO
      =================================================== */}

      <section className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-400/10">
            <ArrowLeftRight
              size={21}
              className="text-sky-300"
            />
          </div>

          <div>
            <h2 className="text-lg font-semibold">
              Substituição de plantão
            </h2>

            <p className="mt-1 text-sm text-white/50">
              Registre um substituto para um plantão específico,
              preservando a escala semanal original.
            </p>
          </div>
        </div>

        <form
          onSubmit={salvarSubstituicao}
          className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          <Campo label="Data do plantão *">
            <input
              type="date"
              required
              value={formSubstituicao.data}
              onChange={(event) =>
                alterarDataSubstituicao(event.target.value)
              }
              className={CLASSE_INPUT}
            />
          </Campo>

          <Campo label="Dia da semana">
            <input
              type="text"
              readOnly
              value={
                diaSubstituicao >= 0
                  ? obterNomeDia(diaSubstituicao)
                  : ""
              }
              className={`${CLASSE_INPUT} cursor-not-allowed text-white/55`}
            />
          </Campo>

          <Campo label="Porteiro original *">
            <select
              required
              value={formSubstituicao.porteiroOriginalId}
              onChange={(event) =>
                alterarPorteiroOriginal(event.target.value)
              }
              className={CLASSE_SELECT}
            >
              <option value="">
                Selecione o porteiro do plantão
              </option>

              {porteirosAtivos.map((porteiro) => {
                const possuiEscala = (
                  porteiro.escalaSemanal || []
                ).some(
                  (turno) =>
                    Number(turno.diaSemana) ===
                    diaSubstituicao
                );

                return (
                  <option
                    key={porteiro.id}
                    value={porteiro.id}
                    disabled={!possuiEscala}
                  >
                    {porteiro.nome}
                    {!possuiEscala
                      ? " — sem escala neste dia"
                      : ""}
                  </option>
                );
              })}
            </select>
          </Campo>

          <Campo label="Horário do plantão *">
            <select
              required
              value={formSubstituicao.turnoSelecionado}
              onChange={(event) =>
                atualizarCampoSubstituicao(
                  "turnoSelecionado",
                  event.target.value
                )
              }
              disabled={!formSubstituicao.porteiroOriginalId}
              className={`${CLASSE_SELECT} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <option value="">
                Selecione o horário
              </option>

              {turnosDisponiveis.map((turno, indice) => {
                const valor =
                  `${turno.inicio}|${turno.fim}`;

                return (
                  <option
                    key={`${valor}-${indice}`}
                    value={valor}
                  >
                    {turno.inicio} – {turno.fim}
                  </option>
                );
              })}
            </select>
          </Campo>

          <Campo label="Porteiro substituto *">
            <select
              required
              value={formSubstituicao.porteiroSubstitutoId}
              onChange={(event) =>
                atualizarCampoSubstituicao(
                  "porteiroSubstitutoId",
                  event.target.value
                )
              }
              disabled={!formSubstituicao.porteiroOriginalId}
              className={`${CLASSE_SELECT} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <option value="">
                Selecione o substituto
              </option>

              {porteirosSubstitutos.map((porteiro) => (
                <option
                  key={porteiro.id}
                  value={porteiro.id}
                >
                  {porteiro.nome}
                </option>
              ))}
            </select>
          </Campo>

          <div className="md:col-span-2">
            <Campo label="Motivo da substituição *">
              <textarea
                required
                rows={3}
                maxLength={500}
                value={formSubstituicao.motivo}
                onChange={(event) =>
                  atualizarCampoSubstituicao(
                    "motivo",
                    event.target.value
                  )
                }
                placeholder="Ex.: Ausência do porteiro titular neste plantão."
                className={`${CLASSE_INPUT} resize-y`}
              />
            </Campo>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-sky-300/10 bg-sky-400/[0.05] p-4 md:col-span-2 sm:flex-row sm:items-center">
            <InfoIcon />

            <p className="flex-1 text-xs leading-relaxed text-white/55">
              A substituição vale somente para a data e o horário
              selecionados. A escala semanal original não será alterada.
              A página Segurança identificará o substituto automaticamente
              durante o respectivo plantão.
            </p>
          </div>

          <div className="flex justify-end md:col-span-2">
            <button
              type="submit"
              disabled={salvandoSubstituicao}
              className={CLASSE_BOTAO_PRIMARIO}
            >
              {salvandoSubstituicao ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <CalendarClock size={17} />
              )}

              Registrar substituição
            </button>
          </div>
        </form>
      </section>

      {/* ===================================================
          HISTÓRICO DE SUBSTITUIÇÕES
      =================================================== */}

      <section className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <History
                size={20}
                className="text-[#B5D4B8]"
              />

              <h2 className="text-lg font-semibold">
                Histórico de substituições
              </h2>
            </div>

            <p className="mt-1 text-sm text-white/50">
              Consulte as substituições registradas para os plantões.
            </p>
          </div>

          <div className="flex rounded-xl border border-white/10 bg-black/10 p-1">
            <button
              type="button"
              onClick={() => setMostrarHistorico(false)}
              className={`rounded-lg px-4 py-2 text-sm transition ${
                !mostrarHistorico
                  ? "bg-[#6F9272] font-medium text-white"
                  : "text-white/55 hover:text-white"
              }`}
            >
              Ativas ({substituicoesAtivas.length})
            </button>

            <button
              type="button"
              onClick={() => setMostrarHistorico(true)}
              className={`rounded-lg px-4 py-2 text-sm transition ${
                mostrarHistorico
                  ? "bg-[#6F9272] font-medium text-white"
                  : "text-white/55 hover:text-white"
              }`}
            >
              Todas ({substituicoes.length})
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {substituicoesExibidas.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 px-5 py-10 text-center">
              <CalendarDays
                size={28}
                className="text-white/35"
              />

              <h3 className="mt-3 font-medium text-white/75">
                Nenhuma substituição encontrada
              </h3>

              <p className="mt-1 text-sm text-white/40">
                Os registros de substituição aparecerão aqui.
              </p>
            </div>
          ) : (
            substituicoesExibidas.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-white/10 bg-black/[0.10] p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-white/90">
                        {formatarData(item.data)}
                      </h3>

                      {item.status === "ativa" ? (
                        <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                          Ativa
                        </span>
                      ) : (
                        <span className="rounded-full bg-white/[0.07] px-3 py-1 text-xs font-medium text-white/50">
                          Cancelada
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                      <span className="rounded-lg bg-white/[0.06] px-3 py-2 text-white/75">
                        {item.porteiroOriginalNome}
                      </span>

                      <ArrowLeftRight
                        size={15}
                        className="text-[#B5D4B8]"
                      />

                      <span className="rounded-lg bg-[#6F9272]/15 px-3 py-2 text-[#C7DFC9]">
                        {item.porteiroSubstitutoNome}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-white/45">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 size={13} />

                        {item.inicio} – {item.fim}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={13} />

                        {obterNomeDia(
                          obterDiaSemana(item.data)
                        )}
                      </span>
                    </div>

                    {item.motivo && (
                      <p className="mt-3 text-sm leading-relaxed text-white/55">
                        <span className="text-white/75">
                          Motivo:
                        </span>{" "}
                        {item.motivo}
                      </p>
                    )}

                    <p className="mt-3 text-xs text-white/35">
                      Registrado em {formatarDataHora(item.criadoEm)}
                      {item.criadoPorNome
                        ? ` por ${item.criadoPorNome}`
                        : ""}
                    </p>

                    {item.status === "cancelada" &&
                      item.canceladaEm && (
                        <p className="mt-1 text-xs text-white/35">
                          Cancelada em{" "}
                          {formatarDataHora(item.canceladaEm)}
                        </p>
                      )}
                  </div>

                  {item.status === "ativa" && (
                    <button
                      type="button"
                      onClick={() => cancelarSubstituicao(item)}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-300/20 px-4 py-2.5 text-sm text-rose-200/80 transition hover:bg-rose-400/10"
                    >
                      <X size={15} />
                      Cancelar substituição
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* ===================================================
          INFORMAÇÃO SOBRE AS RESPONSABILIDADES
      =================================================== */}

      <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
        <ShieldCheck
          size={19}
          className="mt-0.5 shrink-0 text-[#B5D4B8]"
        />

        <p className="text-xs leading-relaxed text-white/50">
          Os porteiros cadastrados nesta página são integrantes da equipe
          operacional e não recebem contas de acesso ao aplicativo.
          O gerenciamento de escalas e substituições é feito por usuários
          administrativos autenticados e autorizados pelo condomínio.
          As alterações de plantão são registradas sem modificar a escala
          semanal original.
        </p>
      </div>

      {/* ===================================================
          MODAL DE CADASTRO E EDIÇÃO DE PORTEIRO
      =================================================== */}

      {modalPorteiroAberto && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              fecharModalPorteiro();
            }
          }}
        >
          <div className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#26342b] p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6F9272]/20">
                  <UserRoundPlus
                    size={21}
                    className="text-[#B5D4B8]"
                  />
                </div>

                <div>
                  <h2 className="text-lg font-semibold">
                    {formPorteiro.id
                      ? "Editar porteiro"
                      : "Cadastrar porteiro"}
                  </h2>

                  <p className="text-xs text-white/50">
                    Dados pessoais e escala semanal.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={fecharModalPorteiro}
                disabled={salvandoPorteiro}
                className="rounded-lg p-2 text-white/50 transition hover:bg-white/10 hover:text-white"
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={salvarPorteiro}
              className="mt-6 space-y-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Campo label="Nome completo *">
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={formPorteiro.nome}
                    onChange={(event) =>
                      atualizarCampoPorteiro(
                        "nome",
                        event.target.value
                      )
                    }
                    placeholder="Nome do porteiro"
                    className={CLASSE_INPUT}
                  />
                </Campo>

                <Campo label="Telefone">
                  <input
                    type="tel"
                    maxLength={40}
                    value={formPorteiro.telefone}
                    onChange={(event) =>
                      atualizarCampoPorteiro(
                        "telefone",
                        event.target.value
                      )
                    }
                    placeholder="(31) 99999-9999"
                    className={CLASSE_INPUT}
                  />
                </Campo>

                <div className="sm:col-span-2">
                  <Campo
                    label="Foto do porteiro"
                    descricao="Informe um endereço de imagem iniciado com http:// ou https://. A fotografia é opcional."
                  >
                    <input
                      type="url"
                      maxLength={2048}
                      value={formPorteiro.fotoUrl}
                      onChange={(event) =>
                        atualizarCampoPorteiro(
                          "fotoUrl",
                          event.target.value
                        )
                      }
                      placeholder="https://..."
                      className={CLASSE_INPUT}
                    />
                  </Campo>
                </div>
              </div>

              <div className="border-t border-white/10 pt-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <CalendarDays
                        size={19}
                        className="text-[#B5D4B8]"
                      />

                      <h3 className="font-semibold">
                        Escala semanal
                      </h3>
                    </div>

                    <p className="mt-1 text-xs text-white/45">
                      Adicione os dias e horários de trabalho.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={adicionarTurno}
                    className={CLASSE_BOTAO_SECUNDARIO}
                  >
                    <Plus size={16} />
                    Adicionar horário
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {formPorteiro.escalaSemanal.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 px-4 py-7 text-center">
                      <Clock3
                        size={25}
                        className="mx-auto text-white/35"
                      />

                      <p className="mt-3 text-sm text-white/65">
                        Nenhum horário adicionado.
                      </p>

                      <p className="mt-1 text-xs text-white/40">
                        Utilize o botão acima para montar a escala.
                      </p>
                    </div>
                  ) : (
                    formPorteiro.escalaSemanal.map(
                      (turno, indice) => (
                        <div
                          key={turno.chave}
                          className="rounded-xl border border-white/10 bg-white/[0.04] p-4"
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <span className="text-xs font-medium text-white/55">
                              Horário {indice + 1}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                removerTurno(turno.chave)
                              }
                              className="rounded-lg p-2 text-rose-300/70 transition hover:bg-rose-400/10 hover:text-rose-200"
                              aria-label="Remover horário"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <Campo label="Dia">
                              <select
                                value={turno.diaSemana}
                                onChange={(event) =>
                                  atualizarTurno(
                                    turno.chave,
                                    "diaSemana",
                                    event.target.value
                                  )
                                }
                                className={CLASSE_SELECT}
                              >
                                {DIAS_SEMANA.map((dia) => (
                                  <option
                                    key={dia.valor}
                                    value={dia.valor}
                                  >
                                    {dia.nome}
                                  </option>
                                ))}
                              </select>
                            </Campo>

                            <Campo label="Início">
                              <input
                                type="time"
                                required
                                value={turno.inicio}
                                onChange={(event) =>
                                  atualizarTurno(
                                    turno.chave,
                                    "inicio",
                                    event.target.value
                                  )
                                }
                                className={CLASSE_INPUT}
                              />
                            </Campo>

                            <Campo label="Fim">
                              <input
                                type="time"
                                required
                                value={turno.fim}
                                onChange={(event) =>
                                  atualizarTurno(
                                    turno.chave,
                                    "fim",
                                    event.target.value
                                  )
                                }
                                className={CLASSE_INPUT}
                              />
                            </Campo>
                          </div>
                        </div>
                      )
                    )
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-white/40">
                  É permitido cadastrar mais de um turno no mesmo dia.
                  Horários iguais ou conflitantes com os de outro
                  porteiro ativo serão recusados pelo serviço.
                  Para um plantão que termina no dia seguinte,
                  informe um horário final anterior ao horário inicial.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={fecharModalPorteiro}
                  disabled={salvandoPorteiro}
                  className={CLASSE_BOTAO_SECUNDARIO}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={salvandoPorteiro}
                  className={CLASSE_BOTAO_PRIMARIO}
                >
                  {salvandoPorteiro ? (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <Save size={17} />
                  )}

                  {formPorteiro.id
                    ? "Salvar alterações"
                    : "Cadastrar porteiro"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   ÍCONE AUXILIAR
========================================================= */

function InfoIcon() {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-400/10">
      <AlertCircle
        size={18}
        className="text-sky-300"
      />
    </div>
  );
}

export default AdminConta;
