
import React, { useEffect, useMemo, useRef, useState } from "react";

import {
  Megaphone,
  Plus,
  Search,
  Filter,
  CalendarDays,
  CalendarClock,
  Paperclip,
  FileText,
  Pin,
  Eye,
  Trash2,
  Download,
  X,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Bell,
  Building2,
  Send,
  Image,
  Users,
  MessageSquare,
  FilePlus2,
} from "lucide-react";

import useAuth from "@/auth/AuthContext";

import {
  consultarComunicadosAdmin,
  salvarComunicado,
  enviarAnexoComunicado,
  fixarComunicado as fixarComunicadoApi,
  excluirComunicado as excluirComunicadoApi,
  baixarAnexoComunicado,
} from "@/auth/moradaApi";

/* =========================================================
   CONFIGURAÇÕES
========================================================= */

const CATEGORIAS = [
  "Aviso",
  "Assembleia",
  "Ata",
  "Documento",
];

const FILTROS = [
  "Todos",
  ...CATEGORIAS,
];

const LIMITE_ANEXOS = 5;
const TAMANHO_MAXIMO_ANEXO = 10 * 1024 * 1024;

/* =========================================================
   FUNÇÕES AUXILIARES
========================================================= */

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

function obterAutor(user) {
  return (
    user?.nome ||
    user?.displayName ||
    user?.name ||
    "Administrador"
  );
}

function normalizarTexto(valor) {
  return String(valor || "")
    .trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function obterIconeCategoria(categoria) {
  const icones = {
    Aviso: Bell,
    Assembleia: Users,
    Ata: FileText,
    Documento: FilePlus2,
  };

  return icones[categoria] || Megaphone;
}

/* =========================================================
   ETIQUETA DE CATEGORIA
========================================================= */

function CategoriaPill({ categoria }) {
  const configuracoes = {
    Aviso: "border-sky-300/20 bg-sky-400/10 text-sky-200",
    Assembleia: "border-amber-300/20 bg-amber-400/10 text-amber-200",
    Ata: "border-violet-300/20 bg-violet-400/10 text-violet-200",
    Documento: "border-white/15 bg-white/[0.07] text-white/70",
  };

  const Icone = obterIconeCategoria(categoria);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
        configuracoes[categoria] || configuracoes.Documento
      }`}
    >
      <Icone size={13} />
      {categoria}
    </span>
  );
}

/* =========================================================
   INDICADOR DE RESUMO
========================================================= */

function CardResumo({
  titulo,
  quantidade,
  descricao,
  icone: Icone,
  corIcone,
}) {
  return (
    <div className="w-full rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-2xl transition duration-200 hover:border-white/20 hover:bg-white/[0.09] sm:p-5">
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
   FORMULÁRIO DE NOVO COMUNICADO
========================================================= */

function ModalNovoComunicado({
  onFechar,
  onSalvar,
  autor,
  salvando = false,
}) {
  const arquivoRef = useRef(null);

  const [categoria, setCategoria] = useState("Aviso");
  const [titulo, setTitulo] = useState("");
  const [resumo, setResumo] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [publico, setPublico] = useState("Todos os moradores");
  const [validade, setValidade] = useState("");
  const [fixado, setFixado] = useState(false);
  const [arquivos, setArquivos] = useState([]);
  const [erro, setErro] = useState("");

  const selecionarArquivos = (event) => {
    const selecionados = Array.from(event.target.files || []);

    if (arquivos.length + selecionados.length > LIMITE_ANEXOS) {
      setErro(`Você pode anexar no máximo ${LIMITE_ANEXOS} arquivos.`);
      event.target.value = "";
      return;
    }

    if (
      selecionados.some(
        (arquivo) => arquivo.size > TAMANHO_MAXIMO_ANEXO
      )
    ) {
      setErro("Cada arquivo deve ter no máximo 10 MB.");
      event.target.value = "";
      return;
    }

    setErro("");

    setArquivos((anteriores) => [
      ...anteriores,
      ...selecionados.map((arquivo) => ({
        arquivo,
        nome: arquivo.name,
        tamanho: arquivo.size,
        tipo: arquivo.type,
      })),
    ]);

    event.target.value = "";
  };

  const removerArquivo = (indice) => {
    setArquivos((anteriores) =>
      anteriores.filter((_, index) => index !== indice)
    );
  };

  const validarFormulario = () => {
    if (!titulo.trim()) {
      setErro("Informe o título do comunicado.");
      return false;
    }

    if (!conteudo.trim()) {
      setErro("Escreva o conteúdo do comunicado.");
      return false;
    }

    if (validade && validade < obterDataLocalISO()) {
      setErro("A validade não pode ser uma data passada.");
      return false;
    }

    return true;
  };

  const finalizar = (publicado) => {
    setErro("");

    if (!validarFormulario()) return;

    onSalvar({
      categoria,
      titulo: titulo.trim(),
      resumo: resumo.trim(),
      conteudo: conteudo.trim(),
      publico,
      validade,
      fixado,
      arquivos,
      autor,
      publicado,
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

        {/* CABEÇALHO DO MODAL */}

        <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2 text-[#A9CCA9]">
              <Megaphone size={19} />

              <span className="text-xs font-semibold uppercase tracking-wider">
                Central de comunicação
              </span>
            </div>

            <h2 className="mt-2 text-xl font-semibold text-white">
              Novo comunicado
            </h2>

            <p className="mt-1 text-sm text-white/50">
              Prepare uma publicação para os moradores.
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

        {/* CONTEÚDO */}

        <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5 sm:p-6">

          {/* CATEGORIA */}

          <div>
            <label className="mb-2 block text-xs font-medium text-white/65">
              Categoria
            </label>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CATEGORIAS.map((item) => {
                const selecionado = categoria === item;
                const Icone = obterIconeCategoria(item);

                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategoria(item)}
                    className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-medium transition ${
                      selecionado
                        ? "border-[#8DBA91]/50 bg-[#6F9272]/20 text-[#C4E1C4]"
                        : "border-white/10 bg-white/[0.04] text-white/60 hover:bg-white/[0.08]"
                    }`}
                  >
                    <Icone size={15} />
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TÍTULO */}

          <div>
            <label className="mb-2 block text-xs font-medium text-white/65">
              Título do comunicado
            </label>

            <input
              type="text"
              value={titulo}
              onChange={(event) => setTitulo(event.target.value)}
              placeholder="Ex.: Manutenção programada do elevador"
              maxLength={120}
              className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
            />

            <p className="mt-1 text-right text-[10px] text-white/35">
              {titulo.length}/120
            </p>
          </div>

          {/* RESUMO */}

          <div>
            <label className="mb-2 block text-xs font-medium text-white/65">
              Resumo
              <span className="ml-1 text-white/35">
                (opcional)
              </span>
            </label>

            <input
              type="text"
              value={resumo}
              onChange={(event) => setResumo(event.target.value)}
              placeholder="Uma breve descrição para a visualização inicial"
              maxLength={180}
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-4 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
            />
          </div>

          {/* CONTEÚDO */}

          <div>
            <label className="mb-2 block text-xs font-medium text-white/65">
              Conteúdo
            </label>

            <textarea
              value={conteudo}
              onChange={(event) => setConteudo(event.target.value)}
              placeholder="Escreva aqui todas as informações do comunicado..."
              rows={7}
              maxLength={10000}
              className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.06] p-4 text-sm leading-relaxed text-white outline-none placeholder:text-white/30 focus:border-[#8DBA91]/50"
            />

            <p className="mt-1 text-right text-[10px] text-white/35">
              {conteudo.length}/10000
            </p>
          </div>

          {/* DESTINATÁRIOS E VALIDADE */}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-medium text-white/65">
                Destinatários
              </label>

              <select
                value={publico}
                onChange={(event) => setPublico(event.target.value)}
                className="h-11 w-full rounded-xl border border-white/10 bg-[#253A2D] px-3 text-sm text-white outline-none focus:border-[#8DBA91]/50"
              >
                <option>Todos os moradores</option>
                <option>Bloco específico</option>
                <option>Administradores</option>
              </select>

              <p className="mt-1 text-[10px] text-white/35">
                O direcionamento por bloco será integrado posteriormente.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-white/65">
                Validade da publicação
              </label>

              <input
                type="date"
                min={obterDataLocalISO()}
                value={validade}
                onChange={(event) => setValidade(event.target.value)}
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 text-sm text-white outline-none focus:border-[#8DBA91]/50"
              />

              <p className="mt-1 text-[10px] text-white/35">
                Opcional.
              </p>
            </div>
          </div>

          {/* ANEXOS */}

          <div>
            <label className="mb-2 block text-xs font-medium text-white/65">
              Anexos e documentos
            </label>

            <input
              ref={arquivoRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
              onChange={selecionarArquivos}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => arquivoRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/[0.035] px-4 py-5 text-sm text-white/65 transition hover:border-[#8DBA91]/50 hover:bg-white/[0.06]"
            >
              <Paperclip size={17} className="text-[#A9CCA9]" />
              Adicionar arquivos
            </button>

            <p className="mt-2 text-[10px] text-white/35">
              Até 5 arquivos, com limite de 10 MB por arquivo. PDF, Word e imagens.
            </p>

            {arquivos.length > 0 && (
              <div className="mt-3 space-y-2">
                {arquivos.map((arquivo, indice) => (
                  <div
                    key={`${arquivo.nome}-${indice}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText size={16} className="shrink-0 text-[#A9CCA9]" />

                      <span className="truncate text-xs text-white/75">
                        {arquivo.nome}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => removerArquivo(indice)}
                      className="shrink-0 rounded-lg p-1.5 text-white/40 transition hover:bg-rose-400/10 hover:text-rose-300"
                      aria-label={`Remover ${arquivo.nome}`}
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* FIXAR */}

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <input
              type="checkbox"
              checked={fixado}
              onChange={(event) => setFixado(event.target.checked)}
              className="mt-0.5 accent-[#6F9272]"
            />

            <span className="flex-1">
              <span className="flex items-center gap-2 text-sm font-medium text-white/80">
                <Pin size={15} className="text-[#A9CCA9]" />
                Fixar comunicado
              </span>

              <span className="mt-1 block text-xs text-white/45">
                Destacar a publicação no início da lista de comunicados.
              </span>
            </span>
          </label>

          {/* AVISO DE INTEGRAÇÃO */}

          <div className="rounded-xl border border-amber-300/15 bg-amber-400/[0.06] p-3">
            <div className="flex items-start gap-2">
              <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-200" />

              <p className="text-xs leading-relaxed text-white/60">
                Esta versão permite visualizar e preparar publicações localmente. O armazenamento permanente, a entrega das notificações e o envio real dos anexos serão conectados ao servidor em uma próxima etapa.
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
              disabled={salvando}
              className="rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-medium text-white/75 transition hover:bg-white/[0.10] disabled:opacity-50"
            >
              Fechar
            </button>

            <button
              type="button"
              onClick={() => finalizar(false)}
              disabled={salvando}
              className="rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-medium text-white/80 transition hover:bg-white/[0.10] disabled:opacity-50"
            >
              Salvar rascunho
            </button>

            <button
              type="button"
              onClick={() => finalizar(true)}
              disabled={salvando}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6F9272] px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#5C7D60] disabled:opacity-50"
            >
              <Send size={16} />
              {salvando ? "Salvando..." : "Publicar"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* =========================================================
   CARD DE COMUNICADO
========================================================= */

function CardComunicado({
  comunicado,
  onAlternarFixado,
  onExcluir,
  onBaixarAnexo,
}) {
  const [expandido, setExpandido] = useState(false);

  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-2xl transition hover:border-white/20 sm:p-5">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <CategoriaPill categoria={comunicado.categoria} />

          {comunicado.publicado ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
              <CheckCircle2 size={13} />
              Publicado
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-200">
              <Clock3 size={13} />
              Rascunho
            </span>
          )}
        </div>

        {comunicado.fixado && (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#A9CCA9]">
            <Pin size={13} />
            Fixado
          </span>
        )}
      </div>

      <h3 className="mt-4 text-base font-semibold leading-snug text-white">
        {comunicado.titulo}
      </h3>

      {comunicado.resumo && (
        <p className="mt-1 text-sm text-white/65">
          {comunicado.resumo}
        </p>
      )}

      <p
        className={`mt-3 whitespace-pre-wrap text-sm leading-relaxed text-white/55 ${
          expandido ? "" : "line-clamp-3"
        }`}
      >
        {comunicado.conteudo}
      </p>

      <button
        type="button"
        onClick={() => setExpandido((valor) => !valor)}
        className="mt-2 text-xs font-medium text-[#A9CCA9] transition hover:text-white"
      >
        {expandido ? "Mostrar menos" : "Ler comunicado completo"}
      </button>

      {comunicado.arquivos?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {comunicado.arquivos.map((arquivo, indice) => (
            <button
              key={`${arquivo.id || arquivo.nome}-${indice}`}
              type="button"
              onClick={() => onBaixarAnexo(comunicado, arquivo)}
              className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-xs text-white/70 transition hover:border-[#8DBA91]/40 hover:bg-white/[0.10] hover:text-white"
              title={`Baixar ${arquivo.nome}`}
            >
              <Download size={12} className="shrink-0 text-[#A9CCA9]" />
              <span className="max-w-[220px] truncate">{arquivo.nome}</span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-col justify-between gap-3 border-t border-white/[0.08] pt-4 sm:flex-row sm:items-center">
        <div className="space-y-1 text-xs text-white/40">
          <p className="flex items-center gap-1.5">
            <CalendarDays size={13} />
            {formatarData(comunicado.criadoEm)}
          </p>

          <p className="flex items-center gap-1.5">
            <Users size={13} />
            {comunicado.publico}
          </p>

          <p className="flex items-center gap-1.5">
            <MessageSquare size={13} />
            Publicado por {comunicado.autor}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAlternarFixado}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 text-xs font-medium text-white/60 transition hover:bg-white/[0.10]"
          >
            <Pin size={13} />
            {comunicado.fixado ? "Desafixar" : "Fixar"}
          </button>

          <button
            type="button"
            onClick={onExcluir}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300/15 bg-rose-400/[0.05] px-3 py-2 text-xs font-medium text-rose-200/70 transition hover:bg-rose-400/10 hover:text-rose-200"
          >
            <Trash2 size={13} />
            Remover
          </button>
        </div>
      </div>
    </article>
  );
}

/* =========================================================
   PÁGINA ADMINISTRATIVA DE COMUNICADOS
========================================================= */

export default function AdminComunicados() {
  const { user, condominioNome } = useAuth();

  const [modalAberto, setModalAberto] = useState(false);
  const [pesquisa, setPesquisa] = useState("");
  const [filtro, setFiltro] = useState("Todos");
  const [statusFiltro, setStatusFiltro] = useState("Todos");
  const [comunicados, setComunicados] = useState([]);

  const autor = obterAutor(user);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erroOperacao, setErroOperacao] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        setCarregando(true);
        setErroOperacao("");

        const resultado = await consultarComunicadosAdmin();

        if (ativo) {
          setComunicados(resultado);
        }
      } catch (erro) {
        if (ativo) {
          setErroOperacao(
            erro.message || "Não foi possível carregar os comunicados."
          );
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregar();

    return () => {
      ativo = false;
    };
  }, []);

  const publicarComunicado = async (novoComunicado) => {
    if (salvando) return;

    setSalvando(true);
    setErroOperacao("");

    let comunicadoSalvo = null;

    try {
      const {
        arquivos: arquivosSelecionados = [],
        ...dados
      } = novoComunicado;

      comunicadoSalvo = await salvarComunicado(dados);

      for (const item of arquivosSelecionados) {
        if (!item.arquivo) continue;

        await enviarAnexoComunicado({
          comunicadoId: comunicadoSalvo.id,
          arquivo: item.arquivo,
        });
      }

      const atualizados = await consultarComunicadosAdmin();

      setComunicados(atualizados);
      setModalAberto(false);
    } catch (erro) {
      if (comunicadoSalvo) {
        try {
          const atualizados = await consultarComunicadosAdmin();
          setComunicados(atualizados);
        } catch {
          setComunicados((anteriores) => [
            comunicadoSalvo,
            ...anteriores.filter((item) => item.id !== comunicadoSalvo.id),
          ]);
        }

        setModalAberto(false);
        setErroOperacao(
          "O comunicado foi salvo, mas houve uma falha no envio de um ou mais anexos. Confira a publicação e tente novamente."
        );
      } else {
        setErroOperacao(
          erro.message || "Não foi possível salvar o comunicado."
        );
      }
    } finally {
      setSalvando(false);
    }
  };

  const alternarFixado = async (id) => {
    const comunicado = comunicados.find((item) => item.id === id);
    if (!comunicado) return;

    const novoValor = !comunicado.fixado;

    try {
      setErroOperacao("");

      await fixarComunicadoApi({
        id,
        fixado: novoValor,
      });

      setComunicados((anteriores) =>
        anteriores.map((item) =>
          item.id === id
            ? { ...item, fixado: novoValor }
            : item
        )
      );
    } catch (erro) {
      setErroOperacao(
        erro.message || "Não foi possível atualizar o comunicado."
      );
    }
  };

  const excluirComunicado = async (id) => {
    try {
      setErroOperacao("");

      await excluirComunicadoApi({ id });

      setComunicados((anteriores) =>
        anteriores.filter((item) => item.id !== id)
      );
    } catch (erro) {
      setErroOperacao(
        erro.message || "Não foi possível excluir o comunicado."
      );
    }
  };

  const baixarAnexo = async (comunicado, arquivo) => {
    try {
      setErroOperacao("");

      const blob = await baixarAnexoComunicado({
        comunicadoId: comunicado.id,
        anexoId: arquivo.id,
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = arquivo.nome || "anexo";
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);
    } catch (erro) {
      setErroOperacao(
        erro.message || "Não foi possível baixar o anexo."
      );
    }
  };

  const comunicadosFiltrados = useMemo(() => {
    const termo = normalizarTexto(pesquisa);

    return comunicados
      .filter((item) => {
        const correspondeCategoria =
          filtro === "Todos" || item.categoria === filtro;

        const correspondeStatus =
          statusFiltro === "Todos" ||
          (statusFiltro === "Publicados" && item.publicado) ||
          (statusFiltro === "Rascunhos" && !item.publicado);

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
          correspondeCategoria &&
          correspondeStatus &&
          correspondePesquisa
        );
      })
      .sort((a, b) => {
        if (a.fixado !== b.fixado) {
          return Number(b.fixado) - Number(a.fixado);
        }

        return new Date(b.criadoEm) - new Date(a.criadoEm);
      });
  }, [comunicados, pesquisa, filtro, statusFiltro]);

  const totalPublicados = comunicados.filter(
    (item) => item.publicado
  ).length;

  const totalRascunhos = comunicados.filter(
    (item) => !item.publicado
  ).length;

  const totalFixados = comunicados.filter(
    (item) => item.fixado
  ).length;

  return (
    <div className="w-full space-y-6 pb-8">

      {/* CABEÇALHO */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#8DBA91]/25 bg-[#6F9272]/15">
            <Megaphone size={23} className="text-[#A9CCA9]" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">
                Comunicados
              </h1>

              <span className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/55">
                Comunicação
              </span>
            </div>

            <p className="mt-1 text-sm text-white/55">
              Compartilhe avisos, assembleias, atas e documentos com os moradores.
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
          Novo comunicado
        </button>
      </div>

      {(carregando || erroOperacao) && (
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3">
          {carregando ? (
            <Clock3 size={17} className="mt-0.5 shrink-0 text-[#A9CCA9]" />
          ) : (
            <AlertCircle size={17} className="mt-0.5 shrink-0 text-amber-200" />
          )}

          <p className="text-xs leading-relaxed text-white/65">
            {carregando ? "Carregando comunicados do condomínio..." : erroOperacao}
          </p>
        </div>
      )}

      {/* INDICADORES */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <CardResumo
          titulo="Total"
          quantidade={comunicados.length}
          descricao="Publicações e rascunhos"
          icone={Megaphone}
          corIcone="text-white"
        />

        <CardResumo
          titulo="Publicados"
          quantidade={totalPublicados}
          descricao="Comunicados publicados"
          icone={CheckCircle2}
          corIcone="text-emerald-300"
        />

        <CardResumo
          titulo="Rascunhos"
          quantidade={totalRascunhos}
          descricao="Aguardando publicação"
          icone={Clock3}
          corIcone="text-amber-200"
        />

        <CardResumo
          titulo="Fixados"
          quantidade={totalFixados}
          descricao="Publicações em destaque"
          icone={Pin}
          corIcone="text-[#A9CCA9]"
        />
      </div>

      {/* LISTAGEM */}

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#102019]/35 shadow-[0_15px_45px_rgba(0,0,0,0.10)] backdrop-blur-2xl">

        {/* TOPO E PESQUISA */}

        <div className="border-b border-white/10 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-semibold text-white">
                Histórico de publicações
              </h2>

              <p className="mt-1 text-xs text-white/45">
                Consulte e organize os comunicados do condomínio.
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
                placeholder="Buscar por título, conteúdo..."
                className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[#8DBA91]/50 focus:bg-white/[0.09]"
              />
            </div>
          </div>

          {/* CATEGORIAS */}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <div className="mr-1 inline-flex items-center gap-1.5 text-xs text-white/45">
              <Filter size={13} />
              Categoria:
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

          {/* STATUS */}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs text-white/45">
              Publicação:
            </span>

            {["Todos", "Publicados", "Rascunhos"].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setStatusFiltro(item)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  statusFiltro === item
                    ? "border-[#8DBA91]/40 bg-[#6F9272]/25 text-[#C4E1C4]"
                    : "border-white/10 bg-white/[0.04] text-white/55 hover:bg-white/[0.08]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* LISTA */}

        <div className="space-y-3 p-3 sm:p-5">
          {carregando && (
            <p className="py-8 text-center text-sm text-white/50">
              Carregando comunicados...
            </p>
          )}

          {!carregando && comunicadosFiltrados.map((comunicado) => (
            <CardComunicado
              key={comunicado.id}
              comunicado={comunicado}
              onAlternarFixado={() => alternarFixado(comunicado.id)}
              onExcluir={() => excluirComunicado(comunicado.id)}
              onBaixarAnexo={baixarAnexo}
            />
          ))}

          {comunicadosFiltrados.length === 0 && (
            <div className="flex flex-col items-center px-5 py-14 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05]">
                <Megaphone size={28} className="text-white/35" />
              </div>

              <p className="mt-4 text-sm font-medium text-white/80">
                {comunicados.length === 0
                  ? "Nenhum comunicado publicado"
                  : "Nenhum comunicado encontrado"}
              </p>

              <p className="mt-1 max-w-sm text-xs leading-relaxed text-white/40">
                {comunicados.length === 0
                  ? "Quando você publicar avisos, assembleias, atas ou documentos, eles aparecerão aqui."
                  : "Não encontramos publicações correspondentes à sua pesquisa ou aos filtros selecionados."}
              </p>

              {comunicados.length === 0 && (
                <button
                  type="button"
                  onClick={() => setModalAberto(true)}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#8DBA91]/30 bg-[#6F9272]/15 px-4 py-2.5 text-xs font-semibold text-[#C4E1C4] transition hover:bg-[#6F9272]/25"
                >
                  <Plus size={15} />
                  Criar primeiro comunicado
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
              {comunicadosFiltrados.length}
            </span>{" "}
            de{" "}
            <span className="font-semibold text-white/75">
              {comunicados.length}
            </span>{" "}
            publicações
          </p>

          <div className="flex items-center gap-1.5 text-[11px] text-white/40">
            <CheckCircle2 size={13} className="text-[#91B994]" />
            Acesso operacional
          </div>
        </div>
      </section>

      {/* AVISO DE PERMISSÃO */}

      <div className="flex items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.035] px-4 py-3">
        <Users size={17} className="mt-0.5 shrink-0 text-[#A9CCA9]" />

        <p className="text-xs leading-relaxed text-white/50">
          Portaria e Síndico podem publicar e consultar comunicados do condomínio. As publicações deverão registrar o autor, a data e o histórico, sem restrições entre esses dois perfis.
        </p>
      </div>

      {modalAberto && (
        <ModalNovoComunicado
          autor={autor}
          salvando={salvando}
          onFechar={() => setModalAberto(false)}
          onSalvar={publicarComunicado}
        />
      )}
    </div>
  );
}

/* =========================================================
   DATA LOCAL
========================================================= */

function obterDataLocalISO() {
  const data = new Date();

  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}
