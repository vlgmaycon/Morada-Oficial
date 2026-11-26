
import React, { useMemo, useState } from "react";

import {
  Settings2,
  Plus,
  Search,
  Filter,
  CalendarDays,
  Clock3,
  Users,
  Wallet,
  ShieldCheck,
  Pencil,
  X,
  CheckCircle2,
  AlertCircle,
  Building2,
  Home,
  Dumbbell,
  Waves,
  Flame,
  PartyPopper,
  CircleDollarSign,
  Save,
  ClipboardList,
  BadgeCheck,
  Info,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

import useAuth from "@/auth/AuthContext";

/* =========================================================
   CONFIGURAÇÕES
========================================================= */

const DIAS_SEMANA = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];

const TIPOS_AREA = [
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

/* =========================================================
   FUNÇÕES AUXILIARES
========================================================= */

function normalizarTexto(valor) {
  return String(valor || "")
    .trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function formatarMoeda(valor) {
  const numero = Number(valor || 0);

  return numero.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function obterIconeArea(nome) {
  const texto = normalizarTexto(nome);

  if (texto.includes("piscina")) return Waves;
  if (texto.includes("academia")) return Dumbbell;
  if (texto.includes("churrasqueira")) return Flame;
  if (
    texto.includes("festa") ||
    texto.includes("gourmet")
  ) {
    return PartyPopper;
  }

  if (texto.includes("quadra")) return Home;

  return Building2;
}

function criarRegraInicial(regra = null) {
  return {
    id: regra?.id || "",
    nome: regra?.nome || "",
    descricao: regra?.descricao || "",
    ativo: regra?.ativo ?? true,

    diasFuncionamento:
      regra?.diasFuncionamento || [
        "Segunda",
        "Terça",
        "Quarta",
        "Quinta",
        "Sexta",
        "Sábado",
        "Domingo",
      ],

    horaInicio: regra?.horaInicio || "08:00",
    horaFim: regra?.horaFim || "22:00",

    capacidade: String(regra?.capacidade ?? "20"),

    duracaoMaximaHoras: String(
      regra?.duracaoMaximaHoras ?? "4"
    ),

    antecedenciaMinimaHoras: String(
      regra?.antecedenciaMinimaHoras ?? "24"
    ),

    antecedenciaMaximaDias: String(
      regra?.antecedenciaMaximaDias ?? "30"
    ),

    limitePorUnidadeMes: String(
      regra?.limitePorUnidadeMes ?? "2"
    ),

    taxaUtilizacao: String(
      regra?.taxaUtilizacao ?? "0"
    ),

    caucao: String(regra?.caucao ?? "0"),

    exigeAprovacao: regra?.exigeAprovacao ?? false,

    prazoCancelamentoHoras: String(
      regra?.prazoCancelamentoHoras ?? "24"
    ),

    regrasTexto: regra?.regrasTexto || "",

    aceiteObrigatorio: true,

    versao: Number(regra?.versao || 0),

    atualizadoEm: regra?.atualizadoEm || "",
  };
}

/* =========================================================
   CARD DE INDICADOR
========================================================= */

function CardResumo({
  titulo,
  quantidade,
  descricao,
  icone: Icone,
  corIcone,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-2xl transition duration-200 hover:border-white/20 hover:bg-white/[0.09] sm:p-5">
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
   CAMPO DO FORMULÁRIO
========================================================= */

function Campo({
  label,
  children,
  descricao,
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-medium text-white/65">
        {label}
      </label>

      {children}

      {descricao && (
        <p className="mt-1 text-[10px] leading-relaxed text-white/35">
          {descricao}
        </p>
      )}
    </div>
  );
}

const CLASSE_INPUT =
  "h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#8DBA91]/50";

/* =========================================================
   MODAL DE CADASTRO E EDIÇÃO DE REGRAS
========================================================= */

function ModalRegra({
  regra,
  onFechar,
  onSalvar,
}) {
  const [formulario, setFormulario] = useState(
    () => criarRegraInicial(regra)
  );

  const [erro, setErro] = useState("");

  const editando = Boolean(regra?.id);

  const alterarCampo = (campo, valor) => {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };

  const alternarDia = (dia) => {
    setFormulario((anterior) => {
      const selecionados = anterior.diasFuncionamento;

      return {
        ...anterior,
        diasFuncionamento: selecionados.includes(dia)
          ? selecionados.filter((item) => item !== dia)
          : [...selecionados, dia],
      };
    });
  };

  const validar = () => {
    if (!formulario.nome.trim()) {
      return "Informe o nome da área comum.";
    }

    if (!formulario.diasFuncionamento.length) {
      return "Selecione pelo menos um dia de funcionamento.";
    }

    if (
      !formulario.horaInicio ||
      !formulario.horaFim ||
      formulario.horaFim <= formulario.horaInicio
    ) {
      return "O horário de término precisa ser posterior ao início.";
    }

    const capacidade = Number(formulario.capacidade);
    const duracao = Number(formulario.duracaoMaximaHoras);
    const antecedenciaMinima = Number(
      formulario.antecedenciaMinimaHoras
    );
    const antecedenciaMaxima = Number(
      formulario.antecedenciaMaximaDias
    );
    const limite = Number(formulario.limitePorUnidadeMes);
    const taxa = Number(formulario.taxaUtilizacao);
    const caucao = Number(formulario.caucao);
    const cancelamento = Number(
      formulario.prazoCancelamentoHoras
    );

    if (!Number.isInteger(capacidade) || capacidade < 1) {
      return "A capacidade precisa ser um número inteiro maior que zero.";
    }

    if (!Number.isInteger(duracao) || duracao < 1) {
      return "Informe uma duração máxima válida.";
    }

    if (
      !Number.isFinite(antecedenciaMinima) ||
      antecedenciaMinima < 0
    ) {
      return "Informe uma antecedência mínima válida.";
    }

    if (
      !Number.isInteger(antecedenciaMaxima) ||
      antecedenciaMaxima < 1
    ) {
      return "A antecedência máxima deve ser de pelo menos um dia.";
    }

    if (!Number.isInteger(limite) || limite < 1) {
      return "O limite por unidade deve ser pelo menos uma reserva.";
    }

    if (
      !Number.isFinite(taxa) ||
      taxa < 0 ||
      !Number.isFinite(caucao) ||
      caucao < 0
    ) {
      return "As taxas e cauções devem ser valores iguais ou superiores a zero.";
    }

    if (
      !Number.isFinite(cancelamento) ||
      cancelamento < 0
    ) {
      return "Informe um prazo de cancelamento válido.";
    }

    if (!formulario.regrasTexto.trim()) {
      return "Escreva as regras que o morador deverá aceitar.";
    }

    return "";
  };

  const salvar = () => {
    const mensagemErro = validar();

    if (mensagemErro) {
      setErro(mensagemErro);
      return;
    }

    setErro("");

    onSalvar({
      ...formulario,
      id:
        formulario.id ||
        `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      versao: editando
        ? Number(regra.versao || 1) + 1
        : 1,
      atualizadoEm: new Date().toISOString(),
      aceiteObrigatorio: true,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-md sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onFechar();
        }
      }}
    >
      <section className="my-auto w-full max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-[#18291F] shadow-2xl">

        {/* CABEÇALHO */}

        <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2 text-[#A9CCA9]">
              <Settings2 size={19} />

              <span className="text-xs font-semibold uppercase tracking-wider">
                Configuração de utilização
              </span>
            </div>

            <h2 className="mt-2 text-xl font-semibold text-white">
              {editando ? "Editar regras" : "Nova área comum"}
            </h2>

            <p className="mt-1 text-sm text-white/50">
              Defina as condições para utilização deste espaço.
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

        {/* FORMULÁRIO */}

        <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5 sm:p-6">

          {/* IDENTIFICAÇÃO */}

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Identificação do espaço
              </h3>

              <p className="mt-1 text-xs text-white/40">
                Informe qual área terá regras próprias.
              </p>
            </div>

            <Campo label="Nome da área comum">
              <select
                value={formulario.nome}
                onChange={(event) =>
                  alterarCampo("nome", event.target.value)
                }
                className="h-11 w-full rounded-xl border border-white/10 bg-[#253A2D] px-3 text-sm text-white outline-none focus:border-[#8DBA91]/50"
              >
                <option value="">Selecione uma área</option>

                {TIPOS_AREA.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </Campo>

            <Campo
              label="Descrição"
              descricao="Informações adicionais para identificar o espaço."
            >
              <input
                value={formulario.descricao}
                onChange={(event) =>
                  alterarCampo("descricao", event.target.value)
                }
                placeholder="Ex.: Salão de festas do bloco principal"
                maxLength={180}
                className={CLASSE_INPUT}
              />
            </Campo>
          </div>

          <div className="border-t border-white/10" />

          {/* HORÁRIOS */}

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Funcionamento e horários
              </h3>

              <p className="mt-1 text-xs text-white/40">
                Configure quando o espaço poderá ser reservado.
              </p>
            </div>

            <Campo label="Dias permitidos">
              <div className="flex flex-wrap gap-2">
                {DIAS_SEMANA.map((dia) => {
                  const selecionado =
                    formulario.diasFuncionamento.includes(dia);

                  return (
                    <button
                      key={dia}
                      type="button"
                      onClick={() => alternarDia(dia)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                        selecionado
                          ? "border-[#8DBA91]/45 bg-[#6F9272]/20 text-[#C4E1C4]"
                          : "border-white/10 bg-white/[0.04] text-white/50 hover:bg-white/[0.08]"
                      }`}
                    >
                      {dia}
                    </button>
                  );
                })}
              </div>
            </Campo>

            <div className="grid grid-cols-2 gap-4">
              <Campo label="Horário de abertura">
                <input
                  type="time"
                  value={formulario.horaInicio}
                  onChange={(event) =>
                    alterarCampo("horaInicio", event.target.value)
                  }
                  className={CLASSE_INPUT}
                />
              </Campo>

              <Campo label="Horário de encerramento">
                <input
                  type="time"
                  value={formulario.horaFim}
                  onChange={(event) =>
                    alterarCampo("horaFim", event.target.value)
                  }
                  className={CLASSE_INPUT}
                />
              </Campo>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Campo
                label="Duração máxima (horas)"
              >
                <input
                  type="number"
                  min="1"
                  max="24"
                  value={formulario.duracaoMaximaHoras}
                  onChange={(event) =>
                    alterarCampo(
                      "duracaoMaximaHoras",
                      event.target.value
                    )
                  }
                  className={CLASSE_INPUT}
                />
              </Campo>

              <Campo
                label="Capacidade de pessoas"
              >
                <input
                  type="number"
                  min="1"
                  value={formulario.capacidade}
                  onChange={(event) =>
                    alterarCampo("capacidade", event.target.value)
                  }
                  className={CLASSE_INPUT}
                />
              </Campo>
            </div>
          </div>

          <div className="border-t border-white/10" />

          {/* LIMITES DE RESERVA */}

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Limites de reserva
              </h3>

              <p className="mt-1 text-xs text-white/40">
                Controle a antecedência e a quantidade de reservas.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Campo
                label="Antecedência mínima (horas)"
              >
                <input
                  type="number"
                  min="0"
                  value={formulario.antecedenciaMinimaHoras}
                  onChange={(event) =>
                    alterarCampo(
                      "antecedenciaMinimaHoras",
                      event.target.value
                    )
                  }
                  className={CLASSE_INPUT}
                />
              </Campo>

              <Campo
                label="Antecedência máxima (dias)"
              >
                <input
                  type="number"
                  min="1"
                  value={formulario.antecedenciaMaximaDias}
                  onChange={(event) =>
                    alterarCampo(
                      "antecedenciaMaximaDias",
                      event.target.value
                    )
                  }
                  className={CLASSE_INPUT}
                />
              </Campo>
            </div>

            <Campo
              label="Limite de reservas por unidade ao mês"
              descricao="Quantidade máxima de reservas que cada unidade poderá realizar neste espaço por mês."
            >
              <input
                type="number"
                min="1"
                value={formulario.limitePorUnidadeMes}
                onChange={(event) =>
                  alterarCampo(
                    "limitePorUnidadeMes",
                    event.target.value
                  )
                }
                className={CLASSE_INPUT}
              />
            </Campo>
          </div>

          <div className="border-t border-white/10" />

          {/* TAXAS */}

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Valores e taxas
              </h3>

              <p className="mt-1 text-xs text-white/40">
                Defina os valores aplicáveis ao uso do espaço.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Campo
                label="Taxa de utilização (R$)"
                descricao="Informe zero para uso gratuito."
              >
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formulario.taxaUtilizacao}
                  onChange={(event) =>
                    alterarCampo(
                      "taxaUtilizacao",
                      event.target.value
                    )
                  }
                  className={CLASSE_INPUT}
                />
              </Campo>

              <Campo
                label="Caução (R$)"
                descricao="Valor de garantia, quando aplicável."
              >
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formulario.caucao}
                  onChange={(event) =>
                    alterarCampo("caucao", event.target.value)
                  }
                  className={CLASSE_INPUT}
                />
              </Campo>
            </div>
          </div>

          <div className="border-t border-white/10" />

          {/* APROVAÇÃO E CANCELAMENTO */}

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Aprovação e cancelamento
              </h3>

              <p className="mt-1 text-xs text-white/40">
                Defina como as solicitações serão processadas.
              </p>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
              <input
                type="checkbox"
                checked={formulario.exigeAprovacao}
                onChange={(event) =>
                  alterarCampo(
                    "exigeAprovacao",
                    event.target.checked
                  )
                }
                className="mt-0.5 accent-[#6F9272]"
              />

              <span className="flex-1">
                <span className="block text-sm font-medium text-white/85">
                  Exigir aprovação administrativa
                </span>

                <span className="mt-1 block text-xs text-white/45">
                  Quando ativada, a reserva aguardará aprovação antes da confirmação.
                </span>
              </span>
            </label>

            <Campo
              label="Prazo mínimo para cancelamento (horas)"
              descricao="Tempo de antecedência exigido para cancelamento pelo morador."
            >
              <input
                type="number"
                min="0"
                value={formulario.prazoCancelamentoHoras}
                onChange={(event) =>
                  alterarCampo(
                    "prazoCancelamentoHoras",
                    event.target.value
                  )
                }
                className={CLASSE_INPUT}
              />
            </Campo>
          </div>

          <div className="border-t border-white/10" />

          {/* REGRAS E ACEITE */}

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Regras de utilização
              </h3>

              <p className="mt-1 text-xs text-white/40">
                Escreva as condições que serão apresentadas ao morador.
              </p>
            </div>

            <Campo
              label="Texto das regras"
              descricao="Ex.: Proibido som após as 22h, obrigatório recolher o lixo e devolver o espaço limpo."
            >
              <textarea
                rows={6}
                maxLength={5000}
                value={formulario.regrasTexto}
                onChange={(event) =>
                  alterarCampo("regrasTexto", event.target.value)
                }
                placeholder="Escreva aqui todas as regras e condições para utilizar esta área..."
                className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.06] p-4 text-sm leading-relaxed text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
              />

              <p className="mt-1 text-right text-[10px] text-white/35">
                {formulario.regrasTexto.length}/5000
              </p>
            </Campo>

            <div className="rounded-xl border border-[#8DBA91]/20 bg-[#6F9272]/[0.08] p-4">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  size={20}
                  className="mt-0.5 shrink-0 text-[#A9CCA9]"
                />

                <div>
                  <p className="text-sm font-semibold text-[#C4E1C4]">
                    Aceite obrigatório do morador
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-white/55">
                    O morador deverá ler e aceitar estas regras antes de concluir uma reserva. O sistema deverá registrar o usuário, a data, o horário e a versão aceita.
                  </p>

                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                    <BadgeCheck size={14} />
                    Obrigatório e não pode ser desativado
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* AVISO DE INTEGRAÇÃO */}

          <div className="rounded-xl border border-amber-300/15 bg-amber-400/[0.06] p-3">
            <div className="flex items-start gap-2">
              <Info
                size={17}
                className="mt-0.5 shrink-0 text-amber-200"
              />

              <p className="text-xs leading-relaxed text-white/60">
                Esta versão permite configurar e visualizar regras localmente. A gravação permanente, o bloqueio de horários, a validação de conflitos e o registro dos aceites serão conectados ao servidor posteriormente.
              </p>
            </div>
          </div>

          {/* ERRO */}

          {erro && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300/20 bg-rose-400/[0.08] p-3 text-xs text-rose-200">
              <AlertCircle size={15} />
              {erro}
            </div>
          )}

          {/* AÇÕES */}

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
              onClick={salvar}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6F9272] px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#5C7D60]"
            >
              <Save size={16} />
              Salvar regras
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* =========================================================
   CARD DE REGRA
========================================================= */

function CardRegra({
  regra,
  onEditar,
  onAlternarStatus,
}) {
  const Icone = obterIconeArea(regra.nome);

  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-2xl transition hover:border-white/20 sm:p-5">

      {/* TÍTULO */}

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#8DBA91]/20 bg-[#6F9272]/15">
            <Icone size={20} className="text-[#A9CCA9]" />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-white">
              {regra.nome}
            </h3>

            <p className="mt-1 truncate text-xs text-white/45">
              {regra.descricao || "Área comum"}
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
            regra.ativo
              ? "border-emerald-300/20 bg-emerald-400/10 text-emerald-300"
              : "border-white/10 bg-white/[0.05] text-white/40"
          }`}
        >
          {regra.ativo ? "Ativa" : "Inativa"}
        </span>
      </div>

      {/* INFORMAÇÕES */}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-3">
          <p className="flex items-center gap-1.5 text-[10px] text-white/40">
            <Clock3 size={12} />
            Horário
          </p>

          <p className="mt-1 text-xs font-semibold text-white/80">
            {regra.horaInicio} – {regra.horaFim}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-3">
          <p className="flex items-center gap-1.5 text-[10px] text-white/40">
            <Users size={12} />
            Capacidade
          </p>

          <p className="mt-1 text-xs font-semibold text-white/80">
            {regra.capacidade} pessoas
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-3">
          <p className="flex items-center gap-1.5 text-[10px] text-white/40">
            <CalendarDays size={12} />
            Limite mensal
          </p>

          <p className="mt-1 text-xs font-semibold text-white/80">
            {regra.limitePorUnidadeMes} por unidade
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.035] p-3">
          <p className="flex items-center gap-1.5 text-[10px] text-white/40">
            <Wallet size={12} />
            Utilização
          </p>

          <p className="mt-1 text-xs font-semibold text-white/80">
            {formatarMoeda(regra.taxaUtilizacao)}
          </p>
        </div>
      </div>

      {/* DIAS */}

      <div className="mt-4">
        <p className="text-[10px] font-medium uppercase tracking-wider text-white/35">
          Dias de funcionamento
        </p>

        <p className="mt-1 text-xs leading-relaxed text-white/65">
          {regra.diasFuncionamento.join(", ")}
        </p>
      </div>

      {/* CONDIÇÕES */}

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[10px] text-white/60">
          {regra.exigeAprovacao
            ? "Aprovação manual"
            : "Aprovação automática"}
        </span>

        <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[10px] text-white/60">
          {Number(regra.antecedenciaMaximaDias)} dias de antecedência
        </span>

        <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[10px] text-white/60">
          Versão {regra.versao}
        </span>
      </div>

      {/* RODAPÉ */}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
        <span className="flex items-center gap-1.5 text-[11px] text-white/40">
          <ShieldCheck size={13} className="text-[#91B994]" />
          Aceite obrigatório
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAlternarStatus}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-white/65 transition hover:bg-white/[0.10]"
          >
            {regra.ativo ? (
              <ToggleRight size={15} />
            ) : (
              <ToggleLeft size={15} />
            )}

            {regra.ativo ? "Desativar" : "Ativar"}
          </button>

          <button
            type="button"
            onClick={onEditar}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6F9272]/20 px-3 py-2 text-xs font-semibold text-[#C4E1C4] transition hover:bg-[#6F9272]/30"
          >
            <Pencil size={13} />
            Editar regras
          </button>
        </div>
      </div>
    </article>
  );
}

/* =========================================================
   PÁGINA ADMINISTRATIVA DE REGRAS
========================================================= */

export default function AdminRegras() {
  const { condominioNome } = useAuth();

  const [regras, setRegras] = useState([]);
  const [pesquisa, setPesquisa] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("Todas");
  const [modalAberto, setModalAberto] = useState(false);
  const [regraEditando, setRegraEditando] = useState(null);

  /* =======================================================
     INDICADORES
  ======================================================= */

  const totalRegras = regras.length;

  const totalAtivas = regras.filter(
    (regra) => regra.ativo
  ).length;

  const totalInativas = regras.filter(
    (regra) => !regra.ativo
  ).length;

  const totalComTaxa = regras.filter(
    (regra) => Number(regra.taxaUtilizacao) > 0
  ).length;

  /* =======================================================
     FILTROS
  ======================================================= */

  const regrasFiltradas = useMemo(() => {
    const termo = normalizarTexto(pesquisa);

    return regras.filter((regra) => {
      const correspondePesquisa =
        !termo ||
        [
          regra.nome,
          regra.descricao,
          regra.regrasTexto,
        ].some((campo) =>
          normalizarTexto(campo).includes(termo)
        );

      const correspondeStatus =
        filtroStatus === "Todas" ||
        (filtroStatus === "Ativas" && regra.ativo) ||
        (filtroStatus === "Inativas" && !regra.ativo);

      return correspondePesquisa && correspondeStatus;
    });
  }, [regras, pesquisa, filtroStatus]);

  /* =======================================================
     SALVAR REGRA
  ======================================================= */

  const salvarRegra = (novaRegra) => {
    setRegras((anteriores) => {
      const existe = anteriores.some(
        (item) => item.id === novaRegra.id
      );

      if (existe) {
        return anteriores.map((item) =>
          item.id === novaRegra.id ? novaRegra : item
        );
      }

      return [novaRegra, ...anteriores];
    });

    setModalAberto(false);
    setRegraEditando(null);
  };

  /* =======================================================
     EDITAR REGRA
  ======================================================= */

  const editarRegra = (regra) => {
    setRegraEditando(regra);
    setModalAberto(true);
  };

  /* =======================================================
     ATIVAR OU DESATIVAR REGRA
  ======================================================= */

  const alternarStatus = (id) => {
    setRegras((anteriores) =>
      anteriores.map((regra) =>
        regra.id === id
          ? {
              ...regra,
              ativo: !regra.ativo,
              versao: Number(regra.versao || 1) + 1,
              atualizadoEm: new Date().toISOString(),
            }
          : regra
      )
    );
  };

  /* =======================================================
     ABRIR NOVA REGRA
  ======================================================= */

  const abrirNovaRegra = () => {
    setRegraEditando(null);
    setModalAberto(true);
  };

  /* =======================================================
     FECHAR MODAL
  ======================================================= */

  const fecharModal = () => {
    setModalAberto(false);
    setRegraEditando(null);
  };

  return (
    <div className="w-full space-y-6 pb-8">

      {/* CABEÇALHO */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#8DBA91]/25 bg-[#6F9272]/15">
            <Settings2 size={23} className="text-[#A9CCA9]" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">
                Regras
              </h1>

              <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/55">
                Configurações
              </span>
            </div>

            <p className="mt-1 text-sm text-white/55">
              Configure as condições de utilização dos espaços do condomínio.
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
          onClick={abrirNovaRegra}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-[#6F9272] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#5C7D60] sm:self-center"
        >
          <Plus size={17} />
          Nova regra
        </button>
      </div>

      {/* AVISO */}

      <div className="flex items-start gap-3 rounded-xl border border-amber-300/15 bg-amber-400/[0.06] px-4 py-3">
        <Info
          size={17}
          className="mt-0.5 shrink-0 text-amber-200"
        />

        <p className="text-xs leading-relaxed text-white/55">
          Cada área comum possui suas próprias regras. As condições configuradas deverão ser apresentadas ao morador antes da reserva, com aceite obrigatório e registro da versão aceita.
        </p>
      </div>

      {/* INDICADORES */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <CardResumo
          titulo="Total de regras"
          quantidade={totalRegras}
          descricao="Áreas configuradas"
          icone={ClipboardList}
          corIcone="text-white"
        />

        <CardResumo
          titulo="Ativas"
          quantidade={totalAtivas}
          descricao="Disponíveis para utilização"
          icone={CheckCircle2}
          corIcone="text-emerald-300"
        />

        <CardResumo
          titulo="Inativas"
          quantidade={totalInativas}
          descricao="Temporariamente desativadas"
          icone={ShieldCheck}
          corIcone="text-rose-300"
        />

        <CardResumo
          titulo="Com cobrança"
          quantidade={totalComTaxa}
          descricao="Áreas com taxa de utilização"
          icone={CircleDollarSign}
          corIcone="text-amber-200"
        />
      </div>

      {/* LISTAGEM */}

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#102019]/35 shadow-[0_15px_45px_rgba(0,0,0,0.10)] backdrop-blur-2xl">

        {/* TOPO */}

        <div className="border-b border-white/10 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-semibold text-white">
                Áreas e regras cadastradas
              </h2>

              <p className="mt-1 text-xs text-white/45">
                Gerencie as condições específicas de cada espaço.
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
                onChange={(event) =>
                  setPesquisa(event.target.value)
                }
                placeholder="Buscar área ou regra..."
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[#8DBA91]/50 focus:bg-white/[0.09]"
              />
            </div>
          </div>

          {/* FILTRO DE STATUS */}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <div className="mr-1 inline-flex items-center gap-1.5 text-xs text-white/45">
              <Filter size={13} />
              Situação:
            </div>

            {["Todas", "Ativas", "Inativas"].map((item) => {
              const selecionado = filtroStatus === item;

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFiltroStatus(item)}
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

        {/* RESULTADOS */}

        <div className="space-y-3 p-3 sm:p-5">
          {regrasFiltradas.map((regra) => (
            <CardRegra
              key={regra.id}
              regra={regra}
              onEditar={() => editarRegra(regra)}
              onAlternarStatus={() => alternarStatus(regra.id)}
            />
          ))}

          {regrasFiltradas.length === 0 && (
            <div className="flex flex-col items-center px-5 py-14 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05]">
                <Settings2 size={28} className="text-white/35" />
              </div>

              <p className="mt-4 text-sm font-medium text-white/80">
                {regras.length === 0
                  ? "Nenhuma regra cadastrada"
                  : "Nenhuma regra encontrada"}
              </p>

              <p className="mt-1 max-w-sm text-xs leading-relaxed text-white/40">
                {regras.length === 0
                  ? "Cadastre as condições de funcionamento e utilização das áreas comuns do condomínio."
                  : "Não encontramos regras correspondentes à sua pesquisa ou ao filtro selecionado."}
              </p>

              {regras.length === 0 && (
                <button
                  type="button"
                  onClick={abrirNovaRegra}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#8DBA91]/30 bg-[#6F9272]/15 px-4 py-2.5 text-xs font-semibold text-[#C4E1C4] transition hover:bg-[#6F9272]/25"
                >
                  <Plus size={15} />
                  Cadastrar primeira regra
                </button>
              )}
            </div>
          )}
        </div>

        {/* RODAPÉ */}

        <div className="flex flex-col gap-2 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-white/45">
            Exibindo{" "}
            <span className="font-semibold text-white/75">
              {regrasFiltradas.length}
            </span>{" "}
            de{" "}
            <span className="font-semibold text-white/75">
              {regras.length}
            </span>{" "}
            regras
          </p>

          <div className="flex items-center gap-1.5 text-[11px] text-white/40">
            <ShieldCheck size={13} className="text-[#91B994]" />
            Configuração administrativa
          </div>
        </div>
      </section>

      {/* AVISO DE ACEITE */}

      <div className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.035] px-4 py-3">
        <BadgeCheck
          size={17}
          className="mt-0.5 shrink-0 text-[#A9CCA9]"
        />

        <p className="text-xs leading-relaxed text-white/50">
          Quando uma regra for alterada, sua versão deverá ser atualizada. O morador precisará aceitar a versão vigente antes de realizar uma nova reserva. Os aceites anteriores deverão permanecer registrados para auditoria.
        </p>
      </div>

      {/* MODAL */}

      {modalAberto && (
        <ModalRegra
          regra={regraEditando}
          onFechar={fecharModal}
          onSalvar={salvarRegra}
        />
      )}
    </div>
  );
}
