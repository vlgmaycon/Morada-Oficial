import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  Bell,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Megaphone,
  Paperclip,
  Pin,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";

import {
  consultarComunicadosMorador,
  baixarAnexoComunicado,
} from "@/auth/moradaApi";

/* =========================================================
   FUNÇÕES AUXILIARES
========================================================= */

const CATEGORIAS = [
  "Todos",
  "Aviso",
  "Assembleia",
  "Ata",
  "Documento",
];

function obterDataHoje() {
  const hoje = new Date();

  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function formatarData(data) {
  if (!data) return "Data não informada";

  const valor = new Date(data);

  if (Number.isNaN(valor.getTime())) {
    return "Data não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(valor);
}

function comunicadoExpirado(comunicado) {
  if (!comunicado.validade) return false;

  return comunicado.validade < obterDataHoje();
}

function normalizarTexto(valor) {
  return String(valor || "")
    .trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function formatarTamanho(tamanho) {
  const bytes = Number(tamanho || 0);

  if (!bytes) return "";

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function obterIconeCategoria(categoria) {
  const icones = {
    Aviso: Bell,
    Assembleia: Users,
    Ata: FileText,
    Documento: FileText,
  };

  return icones[categoria] || Megaphone;
}

/* =========================================================
   CATEGORIA
========================================================= */

function CategoriaPill({ categoria }) {
  const configuracoes = {
    Aviso: "bg-sky-50 text-sky-700 border-sky-100",
    Assembleia: "bg-amber-50 text-amber-700 border-amber-100",
    Ata: "bg-violet-50 text-violet-700 border-violet-100",
    Documento: "bg-[#F2F0E9] text-[#77715F] border-[#E8E5DD]",
  };

  const Icone = obterIconeCategoria(categoria);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
        configuracoes[categoria] || configuracoes.Documento
      }`}
    >
      <Icone size={13} />
      {categoria || "Comunicado"}
    </span>
  );
}

/* =========================================================
   CARD DE COMUNICADO
========================================================= */

function CardComunicado({
  comunicado,
  aoBaixarAnexo,
  anexoBaixando,
}) {
  const [expandido, setExpandido] = useState(false);

  const arquivos = Array.isArray(comunicado.arquivos)
    ? comunicado.arquivos
    : [];

  return (
    <article className="rounded-2xl border border-[#E8E5DD] bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6">

      {/* IDENTIFICAÇÃO */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <CategoriaPill categoria={comunicado.categoria} />

        {comunicado.fixado && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6F9272]">
            <Pin size={14} />
            Destaque
          </span>
        )}
      </div>

      {/* TÍTULO */}

      <h2 className="mt-4 text-lg font-semibold leading-snug text-[#595959]">
        {comunicado.titulo}
      </h2>

      {/* RESUMO */}

      {comunicado.resumo && (
        <p className="mt-2 text-sm leading-relaxed text-[#777777]">
          {comunicado.resumo}
        </p>
      )}

      {/* CONTEÚDO */}

      <div
        className={`mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[#686868] ${
          expandido ? "" : "line-clamp-4"
        }`}
      >
        {comunicado.conteudo}
      </div>

      {comunicado.conteudo && comunicado.conteudo.length > 220 && (
        <button
          type="button"
          onClick={() => setExpandido((anterior) => !anterior)}
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#6F9272] transition hover:text-[#526F55]"
        >
          {expandido ? (
            <>
              Mostrar menos
              <ChevronUp size={15} />
            </>
          ) : (
            <>
              Ler comunicado completo
              <ChevronDown size={15} />
            </>
          )}
        </button>
      )}

      {/* ANEXOS */}

      {arquivos.length > 0 && (
        <div className="mt-5 border-t border-[#EEECE6] pt-4">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#777777]">
            <Paperclip size={15} />
            Arquivos e documentos
          </p>

          <div className="space-y-2">
            {arquivos.map((arquivo) => {
              const identificador =
                `${comunicado.id}-${arquivo.id}`;

              const estaBaixando =
                anexoBaixando === identificador;

              return (
                <div
                  key={arquivo.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E8E5DD] bg-[#FAF9F6] p-3 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#78947B]">
                      <FileText size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium text-[#595959]">
                        {arquivo.nome || "Arquivo anexado"}
                      </p>

                      <p className="mt-0.5 text-[11px] text-[#999999]">
                        {formatarTamanho(arquivo.tamanho)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={estaBaixando || !arquivo.id}
                    onClick={() =>
                      aoBaixarAnexo(comunicado, arquivo)
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#6F9272] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5C7D60] disabled:cursor-wait disabled:opacity-60"
                  >
                    <Download size={14} />

                    {estaBaixando
                      ? "Baixando..."
                      : "Baixar arquivo"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* INFORMAÇÕES */}

      <div className="mt-5 flex flex-col gap-2 border-t border-[#EEECE6] pt-4 text-xs text-[#999999] sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
        <span className="flex items-center gap-1.5">
          <CalendarDays size={14} />
          {formatarData(comunicado.criadoEm)}
        </span>

        {comunicado.autor && (
          <span className="flex items-center gap-1.5">
            <Users size={14} />
            Publicado por {comunicado.autor}
          </span>
        )}

        {comunicado.validade && (
          <span>
            Válido até {formatarData(`${comunicado.validade}T12:00:00`)}
          </span>
        )}
      </div>
    </article>
  );
}

/* =========================================================
   PÁGINA DE COMUNICADOS DO MORADOR
========================================================= */

export default function MoradorComunicados() {
  const [comunicados, setComunicados] = useState([]);
  const [pesquisa, setPesquisa] = useState("");
  const [filtro, setFiltro] = useState("Todos");

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [anexoBaixando, setAnexoBaixando] = useState("");

  /* =======================================================
     CARREGAR COMUNICADOS
  ======================================================= */

  const carregarComunicados = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const resultado = await consultarComunicadosMorador();

      setComunicados(
        Array.isArray(resultado) ? resultado : []
      );
    } catch (erroConsulta) {
      setErro(
        erroConsulta.message ||
          "Não foi possível carregar os comunicados."
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarComunicados();
  }, [carregarComunicados]);

  /* =======================================================
     BAIXAR ANEXO
  ======================================================= */

  async function handleBaixarAnexo(comunicado, arquivo) {
    const identificador =
      `${comunicado.id}-${arquivo.id}`;

    if (anexoBaixando) return;

    setAnexoBaixando(identificador);

    try {
      const blob = await baixarAnexoComunicado({
        comunicadoId: comunicado.id,
        anexoId: arquivo.id,
        morador: true,
      });

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      const nomeArquivo = String(
        arquivo.nome || "anexo"
      ).replace(/[\\/:*?"<>|]/g, "_");

      link.download = nomeArquivo;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (erroDownload) {
      window.alert(
        erroDownload.message ||
          "Não foi possível baixar o arquivo."
      );
    } finally {
      setAnexoBaixando("");
    }
  }

  /* =======================================================
     FILTRAR COMUNICADOS
  ======================================================= */

  const comunicadosFiltrados = useMemo(() => {
    const termo = normalizarTexto(pesquisa);

    return comunicados
      .filter((item) => {
        const estaPublicado = item.publicado === true;

        const destinadoAosMoradores =
          item.publico === "Todos os moradores";

        const correspondeCategoria =
          filtro === "Todos" ||
          item.categoria === filtro;

        const correspondePesquisa =
          !termo ||
          [
            item.titulo,
            item.resumo,
            item.conteudo,
            item.autor,
            item.categoria,
          ].some((campo) =>
            normalizarTexto(campo).includes(termo)
          );

        return (
          estaPublicado &&
          destinadoAosMoradores &&
          !comunicadoExpirado(item) &&
          correspondeCategoria &&
          correspondePesquisa
        );
      })
      .sort((a, b) => {
        if (a.fixado !== b.fixado) {
          return Number(b.fixado) - Number(a.fixado);
        }

        return new Date(b.criadoEm) - new Date(a.criadoEm);
      });
  }, [comunicados, pesquisa, filtro]);

  /* =======================================================
     TELA
  ======================================================= */

  return (
    <div className="w-full space-y-6 pb-8">

      {/* CABEÇALHO */}

      <header>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E8EFE7] text-[#6F9272]">
            <Megaphone size={23} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#595959]">
              Comunicados
            </h1>

            <p className="mt-1 text-sm text-[#8A8A8A]">
              Avisos, assembleias, atas e documentos do condomínio.
            </p>
          </div>
        </div>
      </header>

      {/* PESQUISA */}

      <section className="rounded-2xl border border-[#E8E5DD] bg-white p-4 shadow-sm sm:p-5">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A5A197]"
          />

          <input
            type="text"
            value={pesquisa}
            onChange={(event) =>
              setPesquisa(event.target.value)
            }
            placeholder="Buscar comunicados..."
            className="h-12 w-full rounded-xl border border-[#E8E5DD] bg-[#FAF9F6] pl-11 pr-4 text-sm text-[#595959] outline-none transition placeholder:text-[#AAA69D] focus:border-[#89A58F]"
          />
        </div>

        {/* FILTROS */}

        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORIAS.map((categoria) => (
            <button
              key={categoria}
              type="button"
              onClick={() => setFiltro(categoria)}
              className={`rounded-full border px-4 py-2 text-xs font-medium transition ${
                filtro === categoria
                  ? "border-[#6F9272] bg-[#6F9272] text-white"
                  : "border-[#E8E5DD] bg-white text-[#777777] hover:bg-[#F6F5F0]"
              }`}
            >
              {categoria}
            </button>
          ))}
        </div>
      </section>

      {/* CONTEÚDO */}

      {carregando ? (
        <div className="rounded-2xl border border-[#E8E5DD] bg-white px-5 py-14 text-center shadow-sm">
          <RefreshCw
            size={27}
            className="mx-auto animate-spin text-[#6F9272]"
          />

          <p className="mt-4 text-sm font-medium text-[#595959]">
            Carregando comunicados...
          </p>

          <p className="mt-1 text-xs text-[#999999]">
            Buscando as publicações do condomínio.
          </p>
        </div>
      ) : erro ? (
        <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <AlertCircle
            size={28}
            className="mx-auto text-rose-400"
          />

          <p className="mt-3 text-sm font-semibold text-[#595959]">
            Não foi possível carregar os comunicados.
          </p>

          <p className="mt-2 text-xs text-[#888888]">
            {erro}
          </p>

          <button
            type="button"
            onClick={carregarComunicados}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#6F9272] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#5C7D60]"
          >
            <RefreshCw size={14} />
            Tentar novamente
          </button>
        </div>
      ) : comunicadosFiltrados.length === 0 ? (
        <div className="rounded-2xl border border-[#E8E5DD] bg-white px-5 py-14 text-center shadow-sm">
          <Megaphone
            size={32}
            className="mx-auto text-[#B3BBAE]"
          />

          <h2 className="mt-4 text-base font-semibold text-[#595959]">
            Nenhum comunicado encontrado
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#999999]">
            Quando houver avisos, assembleias, atas ou documentos publicados para os moradores, eles aparecerão aqui.
          </p>
        </div>
      ) : (
        <section className="space-y-4">

          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#888888]">
              {comunicadosFiltrados.length}{" "}
              {comunicadosFiltrados.length === 1
                ? "comunicado encontrado"
                : "comunicados encontrados"}
            </p>
          </div>

          {comunicadosFiltrados.map((comunicado) => (
            <CardComunicado
              key={comunicado.id}
              comunicado={comunicado}
              aoBaixarAnexo={handleBaixarAnexo}
              anexoBaixando={anexoBaixando}
            />
          ))}
        </section>
      )}
    </div>
  );
}