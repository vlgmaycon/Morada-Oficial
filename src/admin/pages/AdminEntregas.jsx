import React, { useState } from "react";

import {
  Archive,
  Box,
  CheckCircle2,
  Clock3,
  Filter,
  Info,
  Package,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";

/* =========================================================
   COMPONENTES VISUAIS
========================================================= */

function CardResumo({ titulo, quantidade, descricao, icone: Icone, corIcone = "text-white" }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-2xl sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-white/65">{titulo}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-white">
            {quantidade}
          </p>
          <p className="mt-1 text-xs text-white/45">{descricao}</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.07] p-3">
          <Icone size={21} className={corIcone} />
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const estilos = {
    Pendente: "border-amber-300/20 bg-amber-400/10 text-amber-200",
    Concluída: "border-emerald-300/20 bg-emerald-400/10 text-emerald-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
        estilos[status] || estilos.Pendente
      }`}
    >
      {status === "Concluída" ? <CheckCircle2 size={13} /> : <Clock3 size={13} />}
      {status}
    </span>
  );
}

/* =========================================================
   MODAL DE NOVA ENTREGA — INTERFACE INICIAL
========================================================= */

function ModalNovaEntrega({ aberto, aoFechar }) {
  const [morador, setMorador] = useState("");
  const [bloco, setBloco] = useState("");
  const [apartamento, setApartamento] = useState("");
  const [transportadora, setTransportadora] = useState("");
  const [descricao, setDescricao] = useState("");
  const [volumes, setVolumes] = useState("1");
  const [observacoes, setObservacoes] = useState("");

  if (!aberto) return null;

  function fechar() {
    setMorador("");
    setBloco("");
    setApartamento("");
    setTransportadora("");
    setDescricao("");
    setVolumes("1");
    setObservacoes("");
    aoFechar();
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) fechar();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="nova-entrega-titulo"
        className="my-auto w-full max-w-2xl rounded-3xl border border-white/15 bg-[#14251c]/95 p-5 shadow-2xl backdrop-blur-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#8DBA91]/25 bg-[#6F9272]/15">
              <Package size={21} className="text-[#A9CCA9]" />
            </div>
            <h2 id="nova-entrega-titulo" className="mt-4 text-xl font-semibold text-white">
              Registrar recebimento
            </h2>
            <p className="mt-1 text-sm text-white/55">
              Dados que serão utilizados no registro da encomenda.
            </p>
          </div>

          <button
            type="button"
            onClick={fechar}
            aria-label="Fechar janela"
            className="rounded-xl border border-white/10 bg-white/[0.06] p-2 text-white/65 transition hover:bg-white/[0.12] hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] p-4">
          <Info size={18} className="mt-0.5 shrink-0 text-amber-200" />
          <p className="text-xs leading-relaxed text-white/65">
            Esta é a estrutura inicial da tela. O salvamento, a seleção real de moradores e a geração do código de retirada serão conectados ao servidor na próxima etapa. Nenhum dado deste formulário será enviado ou armazenado agora.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-white/65">Morador destinatário</span>
            <div className="relative">
              <UserRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35" />
              <input
                value={morador}
                onChange={(event) => setMorador(event.target.value)}
                placeholder="Nome do morador (seleção será integrada)"
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] pl-10 pr-4 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
              />
            </div>
          </label>

          <label>
            <span className="mb-1.5 block text-xs font-medium text-white/65">Bloco</span>
            <input
              value={bloco}
              onChange={(event) => setBloco(event.target.value)}
              placeholder="Ex.: A"
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
            />
          </label>

          <label>
            <span className="mb-1.5 block text-xs font-medium text-white/65">Apartamento / unidade</span>
            <input
              value={apartamento}
              onChange={(event) => setApartamento(event.target.value)}
              placeholder="Ex.: 205"
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
            />
          </label>

          <label>
            <span className="mb-1.5 block text-xs font-medium text-white/65">Transportadora / origem</span>
            <input
              value={transportadora}
              onChange={(event) => setTransportadora(event.target.value)}
              placeholder="Ex.: Correios"
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
            />
          </label>

          <label>
            <span className="mb-1.5 block text-xs font-medium text-white/65">Quantidade de volumes</span>
            <input
              type="number"
              min="1"
              max="50"
              value={volumes}
              onChange={(event) => setVolumes(event.target.value)}
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 text-sm text-white outline-none focus:border-[#8DBA91]/50"
            />
          </label>

          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-white/65">Descrição da encomenda</span>
            <input
              value={descricao}
              onChange={(event) => setDescricao(event.target.value)}
              placeholder="Ex.: Caixa pequena, envelope, compra online..."
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
            />
          </label>

          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-white/65">Observações (opcional)</span>
            <textarea
              rows={3}
              value={observacoes}
              onChange={(event) => setObservacoes(event.target.value)}
              placeholder="Informações adicionais sobre o recebimento..."
              className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
            />
          </label>
        </div>

        <div className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row">
          <button
            type="button"
            onClick={fechar}
            className="rounded-xl border border-white/15 bg-white/[0.05] px-5 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/[0.10]"
          >
            Fechar
          </button>
          <button
            type="button"
            disabled
            title="A integração com o servidor será implementada na próxima etapa."
            className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#6F9272]/45 px-5 py-2.5 text-sm font-semibold text-white/55"
          >
            <Plus size={16} />
            Salvar recebimento
          </button>
        </div>
      </section>
    </div>
  );
}

/* =========================================================
   PÁGINA ADMINISTRATIVA — ENTREGAS
========================================================= */

export default function AdminEntregas() {
  const [abaAtiva, setAbaAtiva] = useState("pendentes");
  const [pesquisa, setPesquisa] = useState("");
  const [modalAberto, setModalAberto] = useState(false);

  // A listagem será conectada ao Worker na próxima etapa.

  return (
    <div className="w-full space-y-6 pb-8">
      {/* CABEÇALHO */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#8DBA91]/25 bg-[#6F9272]/15">
            <Package size={23} className="text-[#A9CCA9]" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">
                Entregas
              </h1>
              <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/55">
                Portaria
              </span>
            </div>
            <p className="mt-1 text-sm text-white/55">
              Registre recebimentos e acompanhe a retirada de encomendas.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalAberto(true)}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#6F9272] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6F9272]/15 transition hover:bg-[#5C7D60] sm:self-center"
        >
          <Plus size={17} />
          Registrar entrega
        </button>
      </div>

      {/* INDICADORES */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CardResumo
          titulo="Aguardando retirada"
          quantidade="—"
          descricao="Aguardando conexão com o histórico"
          icone={Clock3}
          corIcone="text-amber-200"
        />
        <CardResumo
          titulo="Recebidas hoje"
          quantidade="—"
          descricao="Aguardando conexão com o histórico"
          icone={Package}
          corIcone="text-[#A9CCA9]"
        />
        <CardResumo
          titulo="Retiradas hoje"
          quantidade="—"
          descricao="Aguardando conexão com o histórico"
          icone={CheckCircle2}
          corIcone="text-emerald-300"
        />
        <CardResumo
          titulo="Total de volumes pendentes"
          quantidade="—"
          descricao="Aguardando conexão com o histórico"
          icone={Box}
          corIcone="text-sky-200"
        />
      </div>

      {/* LISTAGEM */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#102019]/35 shadow-[0_15px_45px_rgba(0,0,0,0.10)] backdrop-blur-2xl">
        <div className="border-b border-white/10 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-semibold text-white">
                Controle de encomendas
              </h2>
              <p className="mt-1 text-xs text-white/45">
                Acompanhe o que chegou e o que já foi retirado.
              </p>
            </div>

            <div className="relative w-full lg:max-w-sm">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={pesquisa}
                onChange={(event) => setPesquisa(event.target.value)}
                placeholder="Buscar morador, unidade ou código..."
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[#8DBA91]/50 focus:bg-white/[0.09]"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <div className="mr-1 inline-flex items-center gap-1.5 text-xs text-white/45">
              <Filter size={13} />
              Exibir:
            </div>
            {[
              { id: "pendentes", label: "Pendentes" },
              { id: "concluidas", label: "Concluídas" },
              { id: "todas", label: "Todas" },
            ].map((aba) => {
              const selecionada = abaAtiva === aba.id;
              return (
                <button
                  key={aba.id}
                  type="button"
                  onClick={() => setAbaAtiva(aba.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    selecionada
                      ? "border-[#8DBA91]/40 bg-[#6F9272]/25 text-[#C4E1C4]"
                      : "border-white/10 bg-white/[0.04] text-white/55 hover:border-white/20 hover:bg-white/[0.08] hover:text-white/80"
                  }`}
                >
                  {aba.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-h-[300px] flex-col items-center justify-center px-5 py-14 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05]">
            <Archive size={27} className="text-white/35" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-white/85">
            Histórico de entregas ainda não conectado
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-white/45">
            Esta página já tem sua estrutura visual. Na próxima etapa vamos conectar o cadastro de moradores, o registro seguro das encomendas e a validação individual do código de retirada.
          </p>
          <button
            type="button"
            onClick={() => setModalAberto(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#8DBA91]/25 bg-[#6F9272]/15 px-4 py-2.5 text-xs font-semibold text-[#C4E1C4] transition hover:bg-[#6F9272]/25"
          >
            <Plus size={15} />
            Visualizar formulário de recebimento
          </button>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-white/40">
            A listagem e os indicadores serão exibidos após a integração com o servidor.
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-white/40">
            <ShieldCheck size={13} className="text-[#91B994]" />
            Operações validadas pelo servidor
          </div>
        </div>
      </section>

      {/* ORIENTAÇÃO DE SEGURANÇA */}
      <div className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.035] px-4 py-3">
        <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#A9CCA9]" />
        <p className="text-xs leading-relaxed text-white/50">
          O código de retirada deverá ser validado pelo servidor e utilizado uma única vez. A confirmação da entrega ficará registrada com data, horário e identificação do responsável pela retirada.
        </p>
      </div>

      <ModalNovaEntrega
        aberto={modalAberto}
        aoFechar={() => setModalAberto(false)}
      />
    </div>
  );
}
