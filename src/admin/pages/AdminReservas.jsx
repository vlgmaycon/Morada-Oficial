
import React, { useEffect, useMemo, useState } from "react";

import {
  CalendarDays,
  CalendarPlus,
  CalendarClock,
  Clock3,
  MapPin,
  Search,
  Filter,
  CheckCircle2,
  CircleDashed,
  ShieldCheck,
  Plus,
  X,
  Home,
  Car,
  Building2,
  AlertCircle,
  ClipboardList,
  Users,
} from "lucide-react";

import useAuth from "@/auth/AuthContext";
import {
  consultarReservasCondominio,
  salvarReservaCondominio,
} from "@/auth/moradaApi";

/* =========================================================
   OPÇÕES DE RESERVA
========================================================= */

const AREAS_COMUNS = [
  "Salão de festas",
  "Churrasqueira",
  "Piscina",
  "Academia",
  "Quadra esportiva",
  "Espaço gourmet",
  "Playground",
  "Sala de reuniões",
  "Outro espaço",
];

const OPCOES_VAGAS = [
  "Vaga de visitante",
  "Vaga operacional",
  "Vaga de serviço",
  "Outra vaga",
];

const FILTROS = [
  "Todas",
  "Áreas comuns",
  "Vagas",
];

/* =========================================================
   UTILITÁRIOS
========================================================= */

function obterDataLocalISO() {
  const data = new Date();

  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function StatusPill({ status }) {
  const configuracoes = {
    Pendente: "border-amber-300/20 bg-amber-400/10 text-amber-200",
    Confirmada: "border-emerald-300/20 bg-emerald-400/10 text-emerald-300",
    Concluída: "border-white/10 bg-white/[0.07] text-white/55",
    Cancelada: "border-rose-300/20 bg-rose-400/10 text-rose-300",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
        configuracoes[status] || configuracoes.Concluída
      }`}
    >
      {status}
    </span>
  );
}

/* =========================================================
   CARD DE INDICADORES
========================================================= */

function CardResumo({
  titulo,
  quantidade,
  descricao,
  icone: Icone,
  corIcone,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-2xl transition hover:border-white/20 hover:bg-white/[0.09] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-white/65">
            {titulo}
          </p>

          <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
            {quantidade}
          </p>

          <p className="mt-1 text-xs text-white/45">
            {descricao}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.07] p-3">
          <Icone size={21} className={corIcone} />
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   FORMULÁRIO DE NOVA RESERVA
========================================================= */

function ModalNovaReserva({
  onFechar,
  areasComuns = [],
  vagasVisitantes = 0,
  onSalvar,
  salvando = false,
  erro = "",
}) {
  const [categoria, setCategoria] = useState("area");
  const [espaco, setEspaco] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [unidade, setUnidade] = useState("");
  const [data, setData] = useState(obterDataLocalISO());
  const [horaInicio, setHoraInicio] = useState("");
  const [horaFim, setHoraFim] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const opcoesEspaco =
    categoria === "area"
      ? areasComuns
      : Array.from(
          { length: vagasVisitantes },
          (_, indice) => `Vaga de visitante ${indice + 1}`
        );

  const formularioValido = Boolean(
    opcoesEspaco.includes(espaco) &&
    responsavel.trim() &&
    unidade.trim() &&
    data &&
    horaInicio &&
    horaFim &&
    horaFim > horaInicio
  );

  async function handleSalvar() {
    if (!formularioValido || salvando) return;

    await onSalvar({
      tipo: categoria,
      espaco,
      responsavel,
      unidade,
      data,
      horaInicio,
      horaFim,
      observacoes,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-md sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onFechar();
        }
      }}
    >
      <section className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-[#18291F] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2 text-[#A9CCA9]">
              <CalendarPlus size={19} />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Nova reserva administrativa
              </span>
            </div>

            <h2 className="mt-2 text-xl font-semibold text-white">
              Registrar reserva
            </h2>

            <p className="mt-1 text-sm text-white/50">
              Preencha os dados da reserva.
            </p>
          </div>

          <button
            type="button"
            onClick={onFechar}
            className="rounded-xl border border-white/10 bg-white/[0.06] p-2 text-white/70 transition hover:bg-white/[0.12]"
            aria-label="Fechar"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <label className="mb-2 block text-xs font-medium text-white/65">
              Tipo de reserva
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCategoria("area");
                  setEspaco("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition ${
                  categoria === "area"
                    ? "border-[#8DBA91]/50 bg-[#6F9272]/20 text-[#C4E1C4]"
                    : "border-white/10 bg-white/[0.04] text-white/60 hover:bg-white/[0.08]"
                }`}
              >
                <Home size={17} />
                Área comum
              </button>

              <button
                type="button"
                onClick={() => {
                  setCategoria("vaga");
                  setEspaco("");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-medium transition ${
                  categoria === "vaga"
                    ? "border-[#8DBA91]/50 bg-[#6F9272]/20 text-[#C4E1C4]"
                    : "border-white/10 bg-white/[0.04] text-white/60 hover:bg-white/[0.08]"
                }`}
              >
                <Car size={17} />
                Vaga
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-white/65">
              Espaço ou vaga
            </label>

            <select
              value={espaco}
              onChange={(event) => setEspaco(event.target.value)}
              className="h-11 w-full rounded-xl border border-white/10 bg-[#253A2D] px-3 text-sm text-white outline-none focus:border-[#8DBA91]/50"
            >
              <option value="">Selecione uma opção</option>

              {opcoesEspaco.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-medium text-white/65">
                Responsável
              </label>

              <input
                value={responsavel}
                onChange={(event) => setResponsavel(event.target.value)}
                placeholder="Nome do responsável"
                maxLength={120}
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-white/65">
                Unidade
              </label>

              <input
                value={unidade}
                onChange={(event) => setUnidade(event.target.value)}
                placeholder="Ex.: Bloco A, Apto 205"
                maxLength={80}
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-white/65">
              Data da reserva
            </label>

            <input
              type="date"
              min={obterDataLocalISO()}
              value={data}
              onChange={(event) => setData(event.target.value)}
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white outline-none focus:border-[#8DBA91]/50"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-xs font-medium text-white/65">
                Horário de início
              </label>

              <input
                type="time"
                value={horaInicio}
                onChange={(event) => setHoraInicio(event.target.value)}
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white outline-none focus:border-[#8DBA91]/50"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-white/65">
                Horário de término
              </label>

              <input
                type="time"
                value={horaFim}
                onChange={(event) => setHoraFim(event.target.value)}
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white outline-none focus:border-[#8DBA91]/50"
              />
            </div>
          </div>

          {horaInicio && horaFim && horaFim <= horaInicio && (
            <p className="flex items-center gap-2 text-xs text-rose-300">
              <AlertCircle size={14} />
              O término precisa ser posterior ao início.
            </p>
          )}

          <div>
            <label className="mb-2 block text-xs font-medium text-white/65">
              Observações
            </label>

            <textarea
              value={observacoes}
              onChange={(event) => setObservacoes(event.target.value)}
              placeholder="Informações adicionais (opcional)"
              rows={3}
              maxLength={500}
              className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.06] p-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
            />
          </div>

          {erro && (
            <div className="rounded-xl border border-rose-300/20 bg-rose-400/[0.08] p-3">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-rose-200">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {erro}
              </p>
            </div>
          )}

          {opcoesEspaco.length === 0 && (
            <div className="rounded-xl border border-amber-300/15 bg-amber-400/[0.06] p-3">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-white/65">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-amber-200" />
                {categoria === "area"
                  ? "Este condomínio ainda não possui áreas comuns cadastradas."
                  : "Este condomínio ainda não possui vagas de visitante cadastradas."}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-[#8DBA91]/15 bg-[#6F9272]/[0.06] p-3">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-white/60">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#A9CCA9]" />
              A reserva será registrada no condomínio após a confirmação de disponibilidade do espaço ou vaga.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onFechar}
              className="rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-medium text-white/75 transition hover:bg-white/[0.10]"
            >
              Fechar
            </button>

            <button
              type="button"
              onClick={handleSalvar}
              disabled={!formularioValido || salvando}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6F9272] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#5C7D60] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarPlus size={16} />
              {salvando ? "Salvando..." : "Salvar reserva"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* =========================================================
   PÁGINA ADMINISTRATIVA DE RESERVAS
========================================================= */

export default function AdminReservas() {
  const { condominioNome } = useAuth();

  const [modalAberto, setModalAberto] = useState(false);
  const [pesquisa, setPesquisa] = useState("");
  const [filtro, setFiltro] = useState("Todas");
  const [reservas, setReservas] = useState([]);
  const [areasComuns, setAreasComuns] = useState([]);
  const [vagasVisitantes, setVagasVisitantes] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erroSalvamento, setErroSalvamento] = useState("");

  async function carregarReservas() {
    const resultado = await consultarReservasCondominio();
    setReservas(resultado.reservas);
    setAreasComuns(resultado.areasComuns);
    setVagasVisitantes(resultado.vagasVisitantes);
  }

  useEffect(() => {
    let ativo = true;

    async function iniciar() {
      try {
        const resultado = await consultarReservasCondominio();

        if (!ativo) return;

        setReservas(resultado.reservas);
        setAreasComuns(resultado.areasComuns);
        setVagasVisitantes(resultado.vagasVisitantes);
        setErroCarregamento("");
      } catch (erro) {
        if (ativo) {
          setErroCarregamento(
            erro.message || "Não foi possível carregar as reservas."
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    iniciar();

    return () => {
      ativo = false;
    };
  }, []);

  async function handleSalvarReserva(dados) {
    if (salvando) return;

    setSalvando(true);
    setErroSalvamento("");

    try {
      await salvarReservaCondominio(dados);
      await carregarReservas();
      setModalAberto(false);
      setErroSalvamento("");
    } catch (erro) {
      setErroSalvamento(
        erro.message || "Não foi possível salvar a reserva."
      );
    } finally {
      setSalvando(false);
    }
  }

  const reservasFiltradas = useMemo(() => {
    const termo = pesquisa.trim().toLocaleLowerCase("pt-BR");

    return reservas.filter((reserva) => {
      const tipo =
        reserva.tipo === "vaga" ? "Vagas" : "Áreas comuns";

      const correspondeFiltro =
        filtro === "Todas" || tipo === filtro;

      const correspondePesquisa =
        !termo ||
        [
          reserva.espaco,
          reserva.responsavel,
          reserva.unidade,
        ].some((campo) =>
          String(campo || "").toLocaleLowerCase("pt-BR").includes(termo)
        );

      return correspondeFiltro && correspondePesquisa;
    });
  }, [reservas, pesquisa, filtro]);

  return (
    <div className="w-full space-y-6 pb-8">

      {/* CABEÇALHO */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#8DBA91]/25 bg-[#6F9272]/15">
            <CalendarDays size={23} className="text-[#A9CCA9]" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">
                Reservas
              </h1>

              <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/55">
                Administração
              </span>
            </div>

            <p className="mt-1 text-sm text-white/55">
              Gerencie as reservas de espaços e vagas do condomínio.
            </p>

            {condominioNome && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-[#A9CCA9]">
                <Building2 size={13} />
                <span>{condominioNome}</span>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalAberto(true)}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#6F9272] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#5C7D60] sm:self-center"
        >
          <Plus size={17} />
          Nova reserva
        </button>
      </div>

      {/* INDICADORES */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <CardResumo
          titulo="Total de reservas"
          quantidade={reservas.length}
          descricao="Registros encontrados"
          icone={ClipboardList}
          corIcone="text-white"
        />

        <CardResumo
          titulo="Áreas comuns"
          quantidade={reservas.filter((r) => r.tipo === "area").length}
          descricao="Reservas de espaços"
          icone={Home}
          corIcone="text-[#A9CCA9]"
        />

        <CardResumo
          titulo="Vagas"
          quantidade={reservas.filter((r) => r.tipo === "vaga").length}
          descricao="Reservas operacionais"
          icone={Car}
          corIcone="text-sky-300"
        />

        <CardResumo
          titulo="Próximas"
          quantidade={reservas.filter(
            (r) =>
              (r.status === "Confirmada" || r.status === "Pendente") &&
              r.data >= obterDataLocalISO()
          ).length}
          descricao="Reservas futuras"
          icone={CalendarClock}
          corIcone="text-amber-200"
        />
      </div>

      {/* LISTAGEM */}

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#102019]/35 shadow-[0_15px_45px_rgba(0,0,0,0.10)] backdrop-blur-2xl">

        <div className="border-b border-white/10 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-semibold text-white">
                Reservas do condomínio
              </h2>

              <p className="mt-1 text-xs text-white/45">
                Consulte a agenda e acompanhe as reservas registradas.
              </p>
            </div>

            <div className="relative w-full lg:max-w-sm">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40"
              />

              <input
                type="text"
                value={pesquisa}
                onChange={(event) => setPesquisa(event.target.value)}
                placeholder="Buscar por espaço, unidade ou responsável..."
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[#8DBA91]/50 focus:bg-white/[0.09]"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <div className="mr-1 inline-flex items-center gap-1.5 text-xs text-white/45">
              <Filter size={13} />
              Tipo:
            </div>

            {FILTROS.map((item) => {
              const selecionado = filtro === item;

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFiltro(item)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    selecionado
                      ? "border-[#8DBA91]/40 bg-[#6F9272]/25 text-[#C4E1C4]"
                      : "border-white/10 bg-white/[0.04] text-white/55 hover:border-white/20 hover:bg-white/[0.08]"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        {/* ESTADO VAZIO */}

        {reservasFiltradas.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05]">
              <CalendarDays size={28} className="text-white/35" />
            </div>

            <p className="mt-4 text-sm font-medium text-white/80">
              {carregando
                ? "Carregando reservas..."
                : erroCarregamento
                  ? "Não foi possível consultar as reservas"
                  : pesquisa || filtro !== "Todas"
                    ? "Nenhuma reserva encontrada"
                    : "Ainda não há reservas registradas"}
            </p>

            <p className="mt-1 max-w-sm text-xs leading-relaxed text-white/40">
              {carregando
                ? "Aguarde enquanto consultamos os registros do condomínio."
                : erroCarregamento
                  ? erroCarregamento
                  : pesquisa || filtro !== "Todas"
                    ? "Tente alterar a pesquisa ou o filtro selecionado."
                    : "As reservas registradas aparecerão aqui, organizadas por espaço, vaga e data."}
            </p>

            <button
              type="button"
              onClick={() => setModalAberto(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#8DBA91]/30 bg-[#6F9272]/15 px-4 py-2.5 text-xs font-semibold text-[#C4E1C4] transition hover:bg-[#6F9272]/25"
            >
              <CalendarPlus size={15} />
              Nova reserva
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.025]">
                  {["Espaço", "Responsável", "Unidade", "Data e horário", "Situação", "Origem"].map((coluna) => (
                    <th key={coluna} className="px-5 py-4 text-[10px] font-semibold uppercase tracking-wider text-white/40">
                      {coluna}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {reservasFiltradas.map((reserva) => (
                  <tr key={reserva.id} className="border-b border-white/[0.06] last:border-0 hover:bg-white/[0.035]">
                    <td className="px-5 py-4 text-sm text-white">{reserva.espaco}</td>
                    <td className="px-5 py-4 text-sm text-white/70">{reserva.responsavel}</td>
                    <td className="px-5 py-4 text-sm text-white/70">{reserva.unidade}</td>
                    <td className="px-5 py-4 text-xs text-white/70">{reserva.data} · {reserva.horario}</td>
                    <td className="px-5 py-4"><StatusPill status={reserva.status} /></td>
                    <td className="px-5 py-4 text-xs text-white/50">{reserva.origem}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* RODAPÉ */}

        <div className="flex flex-col gap-2 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-white/45">
            Exibindo{" "}
            <span className="font-semibold text-white/75">
              {reservasFiltradas.length}
            </span>{" "}
            de{" "}
            <span className="font-semibold text-white/75">
              {reservas.length}
            </span>{" "}
            reservas
          </p>

          <div className="flex items-center gap-1.5 text-[11px] text-white/40">
            <ShieldCheck size={13} className="text-[#91B994]" />
            Acesso operacional
          </div>
        </div>
      </section>

      {/* AVISO DE RESPONSABILIDADE */}

      <div className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.035] px-4 py-3">
        <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#A9CCA9]" />

        <p className="text-xs leading-relaxed text-white/50">
          As reservas realizadas pelos moradores são protegidas. A equipe administrativa poderá consultá-las, mas não poderá editar ou cancelar reservas feitas pelos moradores.
        </p>
      </div>

      {modalAberto && (
        <ModalNovaReserva
          onFechar={() => {
            if (!salvando) {
              setModalAberto(false);
              setErroSalvamento("");
            }
          }}
          areasComuns={areasComuns}
          vagasVisitantes={vagasVisitantes}
          onSalvar={handleSalvarReserva}
          salvando={salvando}
          erro={erroSalvamento}
        />
      )}
    </div>
  );
}
