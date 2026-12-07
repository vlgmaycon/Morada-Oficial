
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  CheckCircle2,
  CircleAlert,
  Clock3,
  Inbox,
  MessageCircle,
  Search,
  Send,
  X,
} from "lucide-react";

import {
  serverTimestamp,
} from "firebase/firestore";

import useAuth from "@/auth/AuthContext";

import {
  atualizarChamado,
  observarChamados,
} from "@/minha area/services/chamadoService";

/* =========================================================
   STATUS DOS CHAMADOS
========================================================= */

const STATUS = {
  ABERTO: "aberto",
  ANDAMENTO: "em_andamento",
  RESOLVIDO: "resolvido",
  FECHADO: "fechado",
};

const STATUS_CONFIG = {
  [STATUS.ABERTO]: {
    label: "Aberto",
    descricao: "Ainda não iniciado",
    icon: CircleAlert,
    badge: "border-[#F0D9C3] bg-[#FBF0E5] text-[#B96F30]",
    iconColor: "text-[#D9823B]",
  },

  [STATUS.ANDAMENTO]: {
    label: "Em andamento",
    descricao: "Em atendimento",
    icon: Clock3,
    badge: "border-[#F0D9C3] bg-[#FBF0E5] text-[#B96F30]",
    iconColor: "text-[#D9823B]",
  },

  [STATUS.RESOLVIDO]: {
    label: "Resolvido",
    descricao: "Problema solucionado",
    icon: CheckCircle2,
    badge: "border-[#D9E6D5] bg-[#EAF1E6] text-[#627A5D]",
    iconColor: "text-[#71896F]",
  },

  [STATUS.FECHADO]: {
    label: "Fechado",
    descricao: "Atendimento encerrado",
    icon: CheckCircle2,
    badge: "border-[#E5E2DA] bg-[#F2F0EA] text-[#77796F]",
    iconColor: "text-[#898B82]",
  },
};

/* =========================================================
   FILTROS
========================================================= */

const FILTROS = [
  {
    id: "todos",
    label: "Todos",
  },
  {
    id: STATUS.ABERTO,
    label: "Abertos",
  },
  {
    id: STATUS.ANDAMENTO,
    label: "Em andamento",
  },
  {
    id: STATUS.RESOLVIDO,
    label: "Resolvidos",
  },
  {
    id: STATUS.FECHADO,
    label: "Fechados",
  },
];

/* =========================================================
   PADRÃO VISUAL MORADA OFICIAL
========================================================= */

const CARD_CLARO = `
  rounded-[25px]
  border border-[#EAE4DB]
  bg-white
  shadow-[0_8px_28px_rgba(55,55,45,0.045)]
`;

const CAMPO_CLARO = `
  w-full
  rounded-2xl
  border border-[#E2DED5]
  bg-[#FFFEFC]
  px-4 py-3
  text-[14px] text-[#394238]
  outline-none
  transition-colors duration-200
  placeholder:text-[#98988F]
  focus:border-[#71896F]
  focus:ring-4 focus:ring-[#71896F]/10
  disabled:cursor-not-allowed
  disabled:opacity-60
`;

/* =========================================================
   PÁGINA DE CHAMADOS
========================================================= */

export default function Chamados() {
  const { user } = useAuth();

  const [chamados, setChamados] = useState([]);

  const [carregando, setCarregando] = useState(true);

  const [erro, setErro] = useState("");

  const [busca, setBusca] = useState("");

  const [filtro, setFiltro] = useState("todos");

  const [
    chamadoSelecionado,
    setChamadoSelecionado,
  ] = useState(null);

  /* =======================================================
     CARREGAMENTO EM TEMPO REAL
  ======================================================= */

  useEffect(() => {
    setCarregando(true);
    setErro("");

    const cancelar = observarChamados(
      (lista) => {
        setChamados(lista);
        setCarregando(false);
        setErro("");
      },
      (error) => {
        console.error(
          "Erro ao carregar chamados:",
          error
        );

        setErro(
          "Não foi possível carregar os chamados."
        );

        setCarregando(false);
      }
    );

    return cancelar;
  }, []);

  /* =======================================================
     FILTRAGEM
  ======================================================= */

  const chamadosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return chamados.filter((chamado) => {
      const status = normalizarStatus(chamado.status);

      const correspondeFiltro =
        filtro === "todos" ||
        status === filtro;

      if (!correspondeFiltro) {
        return false;
      }

      if (!termo) {
        return true;
      }

      const texto = [
        chamado.titulo,
        chamado.assunto,
        chamado.descricao,
        chamado.mensagem,
        chamado.tipo,
        chamado.categoria,
        chamado.condominioNome,
        chamado.nomeCondominio,
        chamado.usuarioNome,
        chamado.nomeUsuario,
        chamado.criadoPorNome,
        chamado.criadoPorEmail,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return texto.includes(termo);
    });
  }, [chamados, busca, filtro]);

  /* =======================================================
     CONTADORES
  ======================================================= */

  const contadores = useMemo(() => {
    return {
      todos: chamados.length,

      [STATUS.ABERTO]: chamados.filter(
        (item) =>
          normalizarStatus(item.status) === STATUS.ABERTO
      ).length,

      [STATUS.ANDAMENTO]: chamados.filter(
        (item) =>
          normalizarStatus(item.status) === STATUS.ANDAMENTO
      ).length,

      [STATUS.RESOLVIDO]: chamados.filter(
        (item) =>
          normalizarStatus(item.status) === STATUS.RESOLVIDO
      ).length,

      [STATUS.FECHADO]: chamados.filter(
        (item) =>
          normalizarStatus(item.status) === STATUS.FECHADO
      ).length,
    };
  }, [chamados]);

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="space-y-6 text-[#343A33]">

      {/* =====================================================
          CABEÇALHO
      ===================================================== */}

      <header className="px-1 pt-1">
        <p className="text-xs font-semibold uppercase tracking-[0.13em] text-[#84917F]">
          Minha Área
        </p>

        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#30382F] sm:text-3xl">
          Chamados
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#85877E]">
          Acompanhe reclamações, feedbacks, sugestões, dúvidas e
          problemas enviados pelos usuários.
        </p>
      </header>

      {/* =====================================================
          BARRA DE PESQUISA
      ===================================================== */}

      <section className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-[#84917F]"
          strokeWidth={1.8}
        />

        <input
          type="text"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Pesquisar chamado..."
          aria-label="Pesquisar chamados"
          className={`
            ${CAMPO_CLARO}
            h-12
            rounded-full
            py-2
            pl-12
            pr-5
            shadow-[0_4px_16px_rgba(55,55,45,0.035)]
          `}
        />
      </section>

      {/* =====================================================
          BARRA DE FILTROS
      ===================================================== */}

      <section className="rounded-2xl border border-[#EAE4DB] bg-white p-1.5 shadow-[0_5px_20px_rgba(55,55,45,0.035)]">
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 xl:grid-cols-5">
          {FILTROS.map((item) => {
            const selecionado = filtro === item.id;
            const quantidade = contadores[item.id] ?? 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFiltro(item.id)}
                aria-pressed={selecionado}
                className={`
                  flex
                  min-h-[46px]
                  min-w-0
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  px-2
                  py-2
                  text-center
                  text-[13px]
                  font-semibold
                  transition-colors
                  duration-200
                  sm:px-3
                  sm:text-[14px]
                  ${
                    selecionado
                      ? "bg-[#71896F] text-white shadow-[0_5px_14px_rgba(89,119,88,0.13)]"
                      : "bg-transparent text-[#535E50] hover:bg-[#EEF1E9]"
                  }
                `}
              >
                <span>{item.label}</span>

                <span className="shrink-0 tabular-nums">
                  {carregando ? "—" : quantidade}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* =====================================================
          ERRO
      ===================================================== */}

      {erro && (
        <section className="flex items-center gap-3 rounded-2xl border border-[#F0D9C3] bg-[#FBF0E5] p-5">
          <CircleAlert className="h-5 w-5 shrink-0 text-[#C27A3D]" />

          <p className="text-sm text-[#965F32]">
            {erro}
          </p>
        </section>
      )}

      {/* =====================================================
          CARREGANDO
      ===================================================== */}

      {carregando && (
        <section className={`${CARD_CLARO} flex min-h-[190px] items-center justify-center p-6`}>
          <div className="text-center">
            <Clock3 className="mx-auto h-8 w-8 animate-pulse text-[#71896F]" />

            <p className="mt-3 text-sm text-[#85877E]">
              Carregando chamados...
            </p>
          </div>
        </section>
      )}

      {/* =====================================================
          NENHUM RESULTADO
      ===================================================== */}

      {!carregando &&
        !erro &&
        chamadosFiltrados.length === 0 && (
          <section className={`${CARD_CLARO} flex min-h-[260px] flex-col items-center justify-center p-8 text-center`}>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2F0EA] text-[#85877E]">
              <Inbox className="h-7 w-7" strokeWidth={1.6} />
            </div>

            <h2 className="mt-5 text-lg font-semibold text-[#30382F]">
              {busca
                ? "Nenhum chamado encontrado"
                : "Nenhum chamado registrado"}
            </h2>

            <p className="mt-2 max-w-md text-sm leading-6 text-[#85877E]">
              {busca
                ? "Tente pesquisar por outro termo ou escolha outro filtro."
                : "Quando um usuário enviar uma reclamação, feedback, sugestão ou problema, ele aparecerá aqui."}
            </p>
          </section>
        )}

      {/* =====================================================
          LISTA DE CHAMADOS
      ===================================================== */}

      {!carregando &&
        !erro &&
        chamadosFiltrados.length > 0 && (
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {chamadosFiltrados.map((chamado) => (
              <ChamadoCard
                key={chamado.id}
                chamado={chamado}
                onAbrir={() => setChamadoSelecionado(chamado)}
              />
            ))}
          </section>
        )}

      {/* =====================================================
          MODAL DO CHAMADO
      ===================================================== */}

      {chamadoSelecionado && (
        <ChamadoModal
          chamado={chamadoSelecionado}
          user={user}
          onFechar={() => setChamadoSelecionado(null)}
        />
      )}

    </div>
  );
}

/* =========================================================
   CARD INDIVIDUAL DO CHAMADO
========================================================= */

function ChamadoCard({
  chamado,
  onAbrir,
}) {
  const status = normalizarStatus(chamado.status);

  const configuracao = obterConfiguracaoStatus(status);
  const IconeStatus = configuracao.icon;

  const titulo =
    chamado.titulo ||
    chamado.assunto ||
    "Chamado sem assunto";

  const tipo =
    chamado.tipo ||
    chamado.categoria ||
    "Chamado";

  const solicitante =
    chamado.usuarioNome ||
    chamado.nomeUsuario ||
    chamado.criadoPorNome ||
    chamado.usuario?.nome ||
    chamado.autor?.nome ||
    "Usuário";

  const condominio =
    chamado.condominioNome ||
    chamado.nomeCondominio ||
    chamado.condominio?.nome ||
    "";

  const descricao =
    chamado.descricao ||
    chamado.mensagem ||
    chamado.detalhes ||
    "Nenhuma descrição informada.";

  const temResposta = Boolean(chamado.respostaAdmin);

  return (
    <button
      type="button"
      onClick={onAbrir}
      className={`
        ${CARD_CLARO}
        w-full
        overflow-hidden
        p-5
        text-left
        transition-all
        duration-200
        hover:border-[#C9D7C5]
        hover:shadow-[0_12px_30px_rgba(55,55,45,0.08)]
        sm:p-6
      `}
    >
      {/* CABEÇALHO */}

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#F0D9C3] bg-[#FBF0E5] px-3 py-1 text-xs font-semibold text-[#B96F30]">
              {tipo}
            </span>

            <span className="text-xs text-[#98988F]">
              #{String(chamado.id || "").slice(0, 8)}
            </span>
          </div>

          <h2 className="mt-3 break-words text-lg font-semibold text-[#30382F]">
            {titulo}
          </h2>
        </div>

        {/* STATUS */}

        <span
          className={`
            flex
            shrink-0
            items-center
            gap-1.5
            rounded-full
            border
            px-3
            py-1.5
            text-[11px]
            font-semibold
            sm:text-xs
            ${configuracao.badge}
          `}
        >
          <IconeStatus
            className={`h-4 w-4 ${configuracao.iconColor}`}
            strokeWidth={1.8}
          />

          {configuracao.label}
        </span>
      </div>

      {/* DESCRIÇÃO */}

      <p className="mt-4 line-clamp-2 text-sm leading-6 text-[#73796F]">
        {descricao}
      </p>

      {/* INFORMAÇÕES */}

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#85877E]">
        <span>{solicitante}</span>

        {condominio && (
          <>
            <span className="text-[#C9BBA8]">•</span>
            <span>{condominio}</span>
          </>
        )}

        <span className="text-[#C9BBA8]">•</span>

        <span>{formatarData(chamado.createdAt)}</span>
      </div>

      {/* RETORNO */}

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#EEE9E1] pt-4">
        <div className="flex min-w-0 items-center gap-2">
          <MessageCircle
            className={`h-5 w-5 shrink-0 ${
              temResposta ? "text-[#71896F]" : "text-[#D9823B]"
            }`}
            strokeWidth={1.8}
          />

          <span className="text-[13px] font-medium text-[#62695E]">
            {temResposta
              ? "Retorno registrado"
              : "Aguardando retorno"}
          </span>
        </div>

        <span className="shrink-0 text-[13px] font-semibold text-[#71896F]">
          Ver chamado →
        </span>
      </div>
    </button>
  );
}

/* =========================================================
   MODAL DO CHAMADO
========================================================= */

function ChamadoModal({
  chamado,
  user,
  onFechar,
}) {
  const [resposta, setResposta] = useState(
    chamado.respostaAdmin || ""
  );

  const [status, setStatus] = useState(
    normalizarStatus(chamado.status)
  );

  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");

  const titulo =
    chamado.titulo ||
    chamado.assunto ||
    "Chamado sem assunto";

  const tipo =
    chamado.tipo ||
    chamado.categoria ||
    "Chamado";

  const descricao =
    chamado.descricao ||
    chamado.mensagem ||
    chamado.detalhes ||
    "Nenhuma descrição informada.";

  const solicitante =
    chamado.usuarioNome ||
    chamado.nomeUsuario ||
    chamado.criadoPorNome ||
    chamado.usuario?.nome ||
    chamado.autor?.nome ||
    "Usuário";

  const email =
    chamado.usuarioEmail ||
    chamado.emailUsuario ||
    chamado.criadoPorEmail ||
    chamado.usuario?.email ||
    chamado.autor?.email ||
    "";

  const condominio =
    chamado.condominioNome ||
    chamado.nomeCondominio ||
    chamado.condominio?.nome ||
    "";

  /* =====================================================
     SALVAR RETORNO
  ===================================================== */

  async function salvarRetorno() {
    if (!chamado.id) {
      return;
    }

    if (
      status === STATUS.RESOLVIDO ||
      status === STATUS.FECHADO
    ) {
      if (!resposta.trim()) {
        setErro(
          "Informe o retorno antes de concluir o chamado."
        );

        return;
      }
    }

    try {
      setSalvando(true);
      setErro("");

      await atualizarChamado(
        chamado.id,
        {
          status,

          respostaAdmin: resposta.trim(),

          respondidoEm: resposta.trim()
            ? serverTimestamp()
            : chamado.respondidoEm || null,

          respondidoPor: resposta.trim()
            ? {
                uid: user?.uid || "",
                nome:
                  user?.nome ||
                  user?.email ||
                  "Super Admin",
                email: user?.email || "",
              }
            : chamado.respondidoPor || null,
        }
      );

      onFechar();
    } catch (error) {
      console.error(
        "Erro ao atualizar chamado:",
        error
      );

      setErro(
        "Não foi possível salvar o retorno. Verifique as permissões do Firebase."
      );
    } finally {
      setSalvando(false);
    }
  }

  const configuracao = obterConfiguracaoStatus(status);

  /* =====================================================
     INTERFACE DO MODAL
  ===================================================== */

  return (
    <div
      className="
        fixed
        inset-0
        z-50
        flex
        items-center
        justify-center
        bg-[#30382F]/40
        p-4
        backdrop-blur-sm
      "
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onFechar();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-chamado"
        className="
          flex
          max-h-[90vh]
          w-full
          max-w-3xl
          flex-col
          overflow-hidden
          rounded-[25px]
          border
          border-[#EAE4DB]
          bg-[#FFFEFC]
          shadow-[0_24px_70px_rgba(40,45,35,0.20)]
        "
      >
        {/* CABEÇALHO */}

        <div className="flex items-start justify-between gap-4 border-b border-[#EEE9E1] bg-[#FBF9F5] p-5 sm:p-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-[#F0D9C3] bg-[#FBF0E5] px-3 py-1 text-xs font-semibold text-[#B96F30]">
                {tipo}
              </span>

              <span className="break-all text-xs text-[#98988F]">
                #{chamado.id}
              </span>
            </div>

            <h2
              id="titulo-modal-chamado"
              className="mt-3 break-words text-xl font-semibold text-[#30382F] sm:text-2xl"
            >
              {titulo}
            </h2>

            <span
              className={`
                mt-3
                inline-flex
                items-center
                gap-1.5
                rounded-full
                border
                px-3
                py-1.5
                text-xs
                font-semibold
                ${configuracao.badge}
              `}
            >
              {configuracao.label}
            </span>
          </div>

          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar chamado"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#85877E] transition-colors hover:bg-[#F0EDE6] hover:text-[#394238]"
          >
            <X className="h-5 w-5" strokeWidth={1.8} />
          </button>
        </div>

        {/* CONTEÚDO */}

        <div className="overflow-y-auto p-5 sm:p-6">

          {/* INFORMAÇÕES DO SOLICITANTE */}

          <div className="grid grid-cols-1 gap-x-6 gap-y-4 border-b border-[#EEE9E1] pb-5 sm:grid-cols-2">
            <InfoItem
              label="Solicitante"
              value={solicitante}
            />

            {email && (
              <InfoItem
                label="E-mail"
                value={email}
              />
            )}

            {condominio && (
              <InfoItem
                label="Condomínio"
                value={condominio}
              />
            )}

            <InfoItem
              label="Enviado em"
              value={formatarDataCompleta(chamado.createdAt)}
            />
          </div>

          {/* RELATO */}

          <section className="border-b border-[#EEE9E1] py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF2E9] text-[#71896F]">
                <MessageCircle
                  className="h-5 w-5"
                  strokeWidth={1.8}
                />
              </div>

              <h3 className="text-[15px] font-semibold text-[#30382F]">
                Relato do usuário
              </h3>
            </div>

            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#62695E]">
              {descricao}
            </p>
          </section>

          {/* RETORNO ANTERIOR */}

          {chamado.respostaAdmin && (
            <section className="border-b border-[#EEE9E1] py-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-[15px] font-semibold text-[#30382F]">
                  Último retorno
                </h3>

                <span className="text-xs text-[#98988F]">
                  {formatarDataCompleta(chamado.respondidoEm)}
                </span>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#62695E]">
                {chamado.respostaAdmin}
              </p>

              {chamado.respondidoPor?.nome && (
                <p className="mt-3 text-xs text-[#85877E]">
                  Respondido por {chamado.respondidoPor.nome}
                </p>
              )}
            </section>
          )}

          {/* ATENDIMENTO */}

          <section className="pt-5">
            <h3 className="text-lg font-semibold text-[#30382F]">
              Atendimento
            </h3>

            <p className="mt-1 text-sm leading-6 text-[#85877E]">
              Registre o retorno e atualize o andamento deste chamado.
            </p>

            {/* STATUS */}

            <div className="mt-5">
              <label
                htmlFor="status-chamado"
                className="mb-2 block text-sm font-medium text-[#535E50]"
              >
                Status
              </label>

              <select
                id="status-chamado"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className={CAMPO_CLARO}
              >
                <option value={STATUS.ABERTO}>
                  Aberto
                </option>

                <option value={STATUS.ANDAMENTO}>
                  Em andamento
                </option>

                <option value={STATUS.RESOLVIDO}>
                  Resolvido
                </option>

                <option value={STATUS.FECHADO}>
                  Fechado
                </option>
              </select>
            </div>

            {/* RESPOSTA */}

            <div className="mt-5">
              <label
                htmlFor="retorno-chamado"
                className="mb-2 block text-sm font-medium text-[#535E50]"
              >
                Retorno ao usuário
              </label>

              <textarea
                id="retorno-chamado"
                value={resposta}
                onChange={(event) => setResposta(event.target.value)}
                rows={6}
                placeholder="Escreva aqui o retorno para o usuário..."
                className={`
                  ${CAMPO_CLARO}
                  resize-y
                  leading-6
                `}
              />
            </div>

            {/* ERRO */}

            {erro && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-[#F0D9C3] bg-[#FBF0E5] p-3 text-sm text-[#965F32]"
              >
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{erro}</span>
              </div>
            )}
          </section>
        </div>

        {/* RODAPÉ */}

        <div className="flex flex-col-reverse gap-3 border-t border-[#EEE9E1] bg-[#FBF9F5] p-5 sm:flex-row sm:justify-end sm:p-6">
          <button
            type="button"
            onClick={onFechar}
            disabled={salvando}
            className="
              inline-flex
              min-h-[48px]
              items-center
              justify-center
              rounded-xl
              border
              border-[#E4DED3]
              bg-white
              px-5
              py-3
              text-sm
              font-semibold
              text-[#60685D]
              transition-colors
              hover:bg-[#F5F2EC]
              disabled:cursor-not-allowed
              disabled:opacity-60
            "
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={salvarRetorno}
            disabled={salvando}
            className="
              inline-flex
              min-h-[48px]
              items-center
              justify-center
              gap-2
              rounded-xl
              bg-[#71896F]
              px-5
              py-3
              text-sm
              font-semibold
              text-white
              shadow-[0_5px_15px_rgba(82,112,80,0.14)]
              transition-colors
              hover:bg-[#5E785C]
              disabled:cursor-not-allowed
              disabled:opacity-60
            "
          >
            <Send className="h-4 w-4" />

            {salvando
              ? "Salvando..."
              : "Salvar retorno"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   INFORMAÇÃO SIMPLES
========================================================= */

function InfoItem({
  label,
  value,
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-[#92938A]">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium text-[#485146]">
        {value}
      </p>
    </div>
  );
}

/* =========================================================
   NORMALIZAR STATUS
========================================================= */

function normalizarStatus(status) {
  if (!status) {
    return STATUS.ABERTO;
  }

  const valor = String(status).toLowerCase();

  if (
    valor === "aberto" ||
    valor === "open"
  ) {
    return STATUS.ABERTO;
  }

  if (
    valor === "em_andamento" ||
    valor === "andamento" ||
    valor === "em andamento" ||
    valor === "in_progress"
  ) {
    return STATUS.ANDAMENTO;
  }

  if (
    valor === "resolvido" ||
    valor === "resolved"
  ) {
    return STATUS.RESOLVIDO;
  }

  if (
    valor === "fechado" ||
    valor === "closed"
  ) {
    return STATUS.FECHADO;
  }

  return STATUS.ABERTO;
}

/* =========================================================
   CONFIGURAÇÃO VISUAL DO STATUS
========================================================= */

function obterConfiguracaoStatus(status) {
  return (
    STATUS_CONFIG[status] ||
    STATUS_CONFIG[STATUS.ABERTO]
  );
}

/* =========================================================
   CONVERTER DATA
========================================================= */

function converterData(valor) {
  if (!valor) {
    return null;
  }

  if (typeof valor?.toDate === "function") {
    return valor.toDate();
  }

  if (valor instanceof Date) {
    return valor;
  }

  if (typeof valor?.toMillis === "function") {
    return new Date(valor.toMillis());
  }

  if (typeof valor === "string") {
    const data = new Date(valor);

    return Number.isNaN(data.getTime())
      ? null
      : data;
  }

  return null;
}

/* =========================================================
   FORMATAR DATA
========================================================= */

function formatarData(valor) {
  const data = converterData(valor);

  if (!data) {
    return "Data não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(data);
}

/* =========================================================
   FORMATAR DATA COMPLETA
========================================================= */

function formatarDataCompleta(valor) {
  const data = converterData(valor);

  if (!data) {
    return "Data não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);
}
