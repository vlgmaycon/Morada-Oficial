
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import {
  Search,
  ShieldCheck,
  Users,
  UserCheck,
  UserX,
  Trash2,
  RotateCcw,
  Eye,
  Pencil,
  KeyRound,
  Building2,
  SlidersHorizontal,
  Loader2,
  RefreshCw,
  X,
  Mail,
  Phone,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { db } from "@/auth/firebase";

import {
  atualizarUsuarioAdministrativo,
  enviarRedefinicaoSenha,
  inativarUsuarioAdministrativo,
  reativarUsuarioAdministrativo,
  excluirUsuarioAdministrativo,
  restaurarUsuarioAdministrativo,
} from "@/auth/moradaApi";

/* =========================================================
   PERFIS ADMINISTRATIVOS
========================================================= */

const PERFIS_ADMINISTRATIVOS = new Set([
  "admin",
  "administrador",
  "sindico",
  "portaria",
  "porteiro",
]);

const PERFIS_PARA_BUSCA = [
  "admin",
  "administrador",
  "sindico",
  "portaria",
  "porteiro",
  "Admin",
  "Administrador",
  "Síndico",
  "Portaria",
  "Porteiro",
];

/* =========================================================
   UTILITÁRIOS
========================================================= */

function normalizarPerfil(valor = "") {
  return String(valor)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function obterNome(usuario) {
  return usuario?.nome || usuario?.name || "Usuário sem nome";
}

function obterPerfilNormalizado(usuario) {
  return normalizarPerfil(
    usuario?.role || usuario?.perfil || ""
  );
}

function usuarioEhAdministrativo(usuario) {
  return PERFIS_ADMINISTRATIVOS.has(
    obterPerfilNormalizado(usuario)
  );
}

function obterPerfil(usuario) {
  const perfil = obterPerfilNormalizado(usuario);

  if (perfil === "sindico") {
    return "Síndico";
  }

  if (perfil === "portaria" || perfil === "porteiro") {
    return "Porteiro";
  }

  return "Administrador";
}

function normalizarStatus(valor = "") {
  return String(valor)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function usuarioFoiExcluido(usuario) {
  const status = normalizarStatus(usuario?.status);

  return (
    usuario?.deleted === true ||
    usuario?.deleted === "true" ||
    ["excluido", "deleted", "apagado"].includes(status)
  );
}

function usuarioEstaAtivo(usuario) {
  if (!usuario || usuarioFoiExcluido(usuario)) return false;

  const status = normalizarStatus(usuario?.status);

  return (
    usuario?.ativo !== false &&
    usuario?.active !== false &&
    usuario?.ativo !== "false" &&
    usuario?.active !== "false" &&
    usuario?.ativo !== 0 &&
    usuario?.active !== 0 &&
    ![
      "inativo",
      "inactive",
      "bloqueado",
      "blocked",
      "desativado",
      "desativada",
      "arquivado",
      "archived",
    ].includes(status)
  );
}

function converterParaData(valor) {
  if (!valor) return null;

  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? null : valor;
  }

  if (typeof valor?.toDate === "function") {
    const data = valor.toDate();
    return data instanceof Date && !Number.isNaN(data.getTime())
      ? data
      : null;
  }

  if (typeof valor === "object") {
    const segundos = valor.seconds ?? valor._seconds;
    if (Number.isFinite(Number(segundos))) {
      const data = new Date(Number(segundos) * 1000);
      return Number.isNaN(data.getTime()) ? null : data;
    }
  }

  if (typeof valor === "number") {
    const data = new Date(valor < 1000000000000 ? valor * 1000 : valor);
    return Number.isNaN(data.getTime()) ? null : data;
  }

  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? null : data;
}

function obterPrazoRestauracao(usuario) {
  const prazoInformado = converterParaData(usuario?.deletedUntil);
  if (prazoInformado) return prazoInformado;

  const dataExclusao = converterParaData(usuario?.deletedAt);
  if (!dataExclusao) return null;

  const prazo = new Date(dataExclusao);
  prazo.setUTCMonth(prazo.getUTCMonth() + 6);
  return prazo;
}

function exclusaoAindaRestauravel(usuario) {
  if (!usuarioFoiExcluido(usuario)) return false;

  const prazo = obterPrazoRestauracao(usuario);
  return Boolean(prazo && Date.now() < prazo.getTime());
}

function formatarData(valor) {
  const data = converterParaData(valor);
  if (!data) return "Data não informada";

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(data);
}

function obterDiasRestantes(usuario) {
  const prazo = obterPrazoRestauracao(usuario);
  if (!prazo) return 0;

  return Math.max(
    0,
    Math.ceil((prazo.getTime() - Date.now()) / 86400000)
  );
}

function obterMensagemErro(error) {
  if (error?.code === "permission-denied") {
    return (
      "O Firebase não autorizou a consulta. " +
      "Precisamos verificar as regras de segurança do Firestore."
    );
  }

  if (error?.code === "auth/network-request-failed") {
    return (
      "Não foi possível conectar ao Firebase. " +
      "Verifique sua internet."
    );
  }

  return (
    error?.message ||
    "Não foi possível concluir a operação."
  );
}

/* =========================================================
   COMPONENTE
========================================================= */

export default function MinhaAreaAdmin() {
  const [administradores, setAdministradores] = useState([]);

  const [pesquisa, setPesquisa] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("Todos");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [enviandoSenha, setEnviandoSenha] = useState("");
  const [alterandoStatus, setAlterandoStatus] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [restaurando, setRestaurando] = useState("");
  const [tooltipAcao, setTooltipAcao] = useState(null);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [adminVisualizado, setAdminVisualizado] = useState(null);
  const [adminEditando, setAdminEditando] = useState(null);
  const [adminParaAlterarStatus, setAdminParaAlterarStatus] =
    useState(null);
  const [adminParaExcluir, setAdminParaExcluir] = useState(null);

  const [formulario, setFormulario] = useState({
    nome: "",
    email: "",
    telefone: "",
    ativo: true,
  });

  /* =======================================================
     CARREGAR ADMINISTRADORES DO FIREBASE
  ======================================================= */

  const carregarAdministradores = useCallback(async () => {
    setCarregando(true);
    setErro("");

    try {
      const usuariosRef = collection(db, "usuarios");

      /*
       * Consulta os dois campos de perfil:
       * role e perfil.
       *
       * Isso também permite localizar cadastros antigos.
       */

      const consultas = await Promise.all([
        getDocs(
          query(
            usuariosRef,
            where("role", "in", PERFIS_PARA_BUSCA)
          )
        ),

        getDocs(
          query(
            usuariosRef,
            where("perfil", "in", PERFIS_PARA_BUSCA)
          )
        ),
      ]);

      /*
       * Une os resultados sem duplicar usuários.
       */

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

            email: dados.email || "",

            telefone:
              dados.telefone ||
              dados.phone ||
              "",

            condominio:
              dados.condominio_nome ||
              dados.condominioNome ||
              "Condomínio não identificado",

            perfilLabel: obterPerfil(dados),

            excluido: usuarioFoiExcluido(dados),
            ativo: usuarioEstaAtivo(dados),
            restaurarAte: obterPrazoRestauracao(dados),
            excluidoVisivel: exclusaoAindaRestauravel(dados),
          };
        })
        .filter((admin) =>
          usuarioEhAdministrativo(admin)
        );

      lista.sort((a, b) =>
        a.nome.localeCompare(
          b.nome,
          "pt-BR"
        )
      );

      setAdministradores(lista);
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao carregar administradores:",
        error
      );

      setErro(obterMensagemErro(error));
      setAdministradores([]);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarAdministradores();
  }, [carregarAdministradores]);

  /* =======================================================
     PESQUISA E FILTROS
  ======================================================= */

  const administradoresVisiveis = useMemo(
    () =>
      administradores.filter(
        (admin) => !admin.excluido || admin.excluidoVisivel
      ),
    [administradores]
  );

  const filtrados = useMemo(() => {
    const termo = pesquisa.trim().toLowerCase();

    return administradoresVisiveis.filter((admin) => {
      const correspondePesquisa = [
        admin.nome,
        admin.email,
        admin.telefone,
        admin.condominio,
        admin.perfilLabel,
      ].some((valor) =>
        String(valor || "")
          .toLowerCase()
          .includes(termo)
      );

      const status = admin.excluido
        ? "Excluído"
        : admin.ativo
          ? "Ativo"
          : "Inativo";

      const correspondeStatus =
        filtroStatus === "Todos" || status === filtroStatus;

      return correspondePesquisa && correspondeStatus;
    });
  }, [
    administradoresVisiveis,
    pesquisa,
    filtroStatus,
  ]);

  /* =======================================================
     INDICADORES
  ======================================================= */

  const contasOperacionais = administradores.filter(
    (admin) => !admin.excluido
  );

  const total = contasOperacionais.length;

  const ativos = contasOperacionais.filter(
    (admin) => admin.ativo
  ).length;

  const inativos = total - ativos;

  const excluidos = administradores.filter(
    (admin) => admin.excluido && admin.excluidoVisivel
  ).length;

  const indicadores = [
    {
      titulo: "Total de administradores",
      valor: total,
      icon: Users,
    },
    {
      titulo: "Contas ativas",
      valor: ativos,
      icon: UserCheck,
    },
    {
      titulo: "Contas inativas",
      valor: inativos,
      icon: UserX,
    },
    {
      titulo: "Excluídos (até 6 meses)",
      valor: excluidos,
      icon: Trash2,
    },
  ];

  /* =======================================================
     ABRIR VISUALIZAÇÃO
  ======================================================= */

  function visualizarAdministrador(admin) {
    setErro("");
    setSucesso("");
    setAdminVisualizado(admin);
  }

  /* =======================================================
     ABRIR EDIÇÃO
  ======================================================= */

  function editarAdministrador(admin) {
    if (!admin || admin.excluido) return;

    setErro("");
    setSucesso("");

    setFormulario({
      nome: admin.nome || "",
      email: admin.email || "",
      telefone: admin.telefone || "",
      ativo: admin.ativo,
    });

    setAdminEditando(admin);
  }

  /* =======================================================
     ALTERAR CAMPO
  ======================================================= */

  function alterarCampo(campo, valor) {
    setFormulario((atual) => ({
      ...atual,
      [campo]: valor,
    }));
  }

  /* =======================================================
     SALVAR ALTERAÇÕES
     Atualiza Authentication e Firestore pelo Worker.
  ======================================================= */

  async function salvarAlteracoes(evento) {
    evento.preventDefault();

    if (!adminEditando || adminEditando.excluido || salvando) return;

    const nome = String(
      formulario.nome || ""
    ).trim();

    const email = String(
      formulario.email || ""
    )
      .trim()
      .toLowerCase();

    const telefone = String(
      formulario.telefone || ""
    ).trim();

    if (!nome) {
      setErro("Informe o nome do administrador.");
      return;
    }

    if (!email) {
      setErro("Informe o e-mail do administrador.");
      return;
    }

    if (!adminEditando.id) {
      setErro("Não foi possível identificar esta conta.");
      return;
    }

    setSalvando(true);
    setErro("");
    setSucesso("");

    try {
      await atualizarUsuarioAdministrativo({
        uid: adminEditando.id,
        nome,
        email,
        telefone,
        ativo: formulario.ativo === true,
      });

      setAdminEditando(null);

      setFormulario({
        nome: "",
        email: "",
        telefone: "",
        ativo: true,
      });

      setSucesso(
        "Dados do administrador atualizados com sucesso."
      );

      await carregarAdministradores();
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao salvar administrador:",
        error
      );

      setErro(obterMensagemErro(error));
    } finally {
      setSalvando(false);
    }
  }

  /* =======================================================
     ENVIAR RECUPERAÇÃO DE SENHA PELO WORKER
  ======================================================= */

  async function redefinirSenha(admin) {
    if (!admin?.id || admin.excluido || !admin.ativo) {
      setErro(
        "Não foi possível identificar esta conta."
      );
      return;
    }

    setEnviandoSenha(admin.id);
    setErro("");
    setSucesso("");

    try {
      const resultado = await enviarRedefinicaoSenha({
        uid: admin.id,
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

  /* =======================================================
     ABRIR CONFIRMAÇÃO DE ALTERAÇÃO DE STATUS
  ======================================================= */

  function abrirAlteracaoStatus(admin) {
    setErro("");
    setSucesso("");
    setAdminParaAlterarStatus(admin);
  }

  /* =======================================================
     FECHAR CONFIRMAÇÃO DE ALTERAÇÃO DE STATUS
  ======================================================= */

  function fecharAlteracaoStatus() {
    if (alterandoStatus) return;

    setAdminParaAlterarStatus(null);
    setAdminParaExcluir(null);
    setErro("");
  }

  /* =======================================================
     INATIVAR OU REATIVAR ADMINISTRADOR
     Preserva o cadastro, o UID e o histórico.
  ======================================================= */

  async function confirmarAlteracaoStatus() {
    if (
      !adminParaAlterarStatus ||
      adminParaAlterarStatus.excluido ||
      alterandoStatus
    ) {
      return;
    }

    const admin = adminParaAlterarStatus;
    const desejaReativar = admin.ativo === false;

    if (!admin.id) {
      setErro(
        "Não foi possível identificar esta conta."
      );
      return;
    }

    setAlterandoStatus(true);
    setErro("");
    setSucesso("");

    try {
      const resultado = desejaReativar
        ? await reativarUsuarioAdministrativo({
            uid: admin.id,
          })
        : await inativarUsuarioAdministrativo({
            uid: admin.id,
          });

      if (
        resultado.uid !== admin.id ||
        resultado.ativo !== desejaReativar
      ) {
        throw new Error(
          "O serviço não confirmou a alteração do status."
        );
      }

      setAdminParaAlterarStatus(null);

      if (adminVisualizado?.id === admin.id) {
        setAdminVisualizado(null);
      }

      if (adminEditando?.id === admin.id) {
        setAdminEditando(null);
      }

      setSucesso(
        desejaReativar
          ? "Administrador reativado com sucesso. O cadastro original e o histórico foram preservados."
          : "Administrador inativado com sucesso. O acesso foi bloqueado e o cadastro original foi preservado."
      );

      await carregarAdministradores();
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao alterar status do administrador:",
        error
      );

      setErro(obterMensagemErro(error));
    } finally {
      setAlterandoStatus(false);
    }
  }

  /* =======================================================
     EXCLUIR ADMINISTRADOR (EXCLUSÃO LÓGICA)
  ======================================================= */

  async function confirmarExclusao() {
    const admin = adminParaExcluir;

    if (!admin?.id || admin.excluido || excluindo) return;

    setExcluindo(true);
    setErro("");
    setSucesso("");

    try {
      const resultado = await excluirUsuarioAdministrativo({
        uid: admin.id,
      });

      if (
        resultado?.uid !== admin.id ||
        resultado?.excluido !== true
      ) {
        throw new Error(
          "O serviço não confirmou a exclusão lógica do administrador."
        );
      }

      setAdminParaExcluir(null);
      setAdminVisualizado(null);
      setAdminEditando(null);
      setAdminParaAlterarStatus(null);

      setFiltroStatus("Excluído");
      setSucesso(
        "Administrador excluído. O cadastro e o histórico foram preservados no Firebase e poderão ser restaurados durante seis meses."
      );

      await carregarAdministradores();
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao excluir administrador:",
        error
      );
      setErro(obterMensagemErro(error));
    } finally {
      setExcluindo(false);
    }
  }

  /* =======================================================
     RESTAURAR ADMINISTRADOR EXCLUÍDO
  ======================================================= */

  async function restaurarAdministrador(admin) {
    if (
      !admin?.id ||
      !admin.excluido ||
      !admin.excluidoVisivel ||
      restaurando
    ) {
      return;
    }

    setRestaurando(admin.id);
    setErro("");
    setSucesso("");

    try {
      const resultado = await restaurarUsuarioAdministrativo({
        uid: admin.id,
      });

      if (
        resultado?.uid !== admin.id ||
        resultado?.restaurado !== true
      ) {
        throw new Error(
          "O serviço não confirmou a restauração do administrador."
        );
      }

      setAdminVisualizado(null);
      setFiltroStatus(resultado.ativo === false ? "Inativo" : "Ativo");
      setSucesso(
        resultado.ativo === false
          ? "Administrador restaurado com o mesmo cadastro e UID. A conta continua inativa, conforme seu estado anterior à exclusão."
          : "Administrador restaurado com sucesso. O acesso e o cadastro original foram recuperados."
      );

      await carregarAdministradores();
    } catch (error) {
      console.error(
        "[MINHA ÁREA] Erro ao restaurar administrador:",
        error
      );
      setErro(obterMensagemErro(error));
    } finally {
      setRestaurando("");
    }
  }

  /* =======================================================
     DICAS DOS BOTÕES DE AÇÃO
  ======================================================= */

  function mostrarTooltipAcao(evento, texto) {
    const elemento = evento?.currentTarget;
    if (!elemento || typeof window === "undefined") return;

    const retangulo = elemento.getBoundingClientRect();
    const larguraMaxima = window.innerWidth || 1024;
    const esquerda = Math.min(
      Math.max(retangulo.left + retangulo.width / 2, 120),
      larguraMaxima - 120
    );
    const topo = retangulo.top >= 54
      ? retangulo.top - 44
      : retangulo.bottom + 8;

    setTooltipAcao({
      texto,
      topo,
      esquerda,
    });
  }

  function ocultarTooltipAcao() {
    setTooltipAcao(null);
  }

  /* =======================================================
     FECHAR MODAIS
  ======================================================= */

  function fecharModais() {
    if (
      salvando ||
      alterandoStatus ||
      excluindo
    ) {
      return;
    }

    setAdminVisualizado(null);
    setAdminEditando(null);
    setAdminParaAlterarStatus(null);
    setAdminParaExcluir(null);
    setErro("");
  }

  /* =======================================================
     RENDERIZAÇÃO
  ======================================================= */

  return (
    <main className="space-y-6">

      {/* CABEÇALHO */}

      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#6F9272]/15 p-3">
              <ShieldCheck
                className="h-7 w-7 text-[#6F9272]"
                strokeWidth={1.8}
              />
            </div>

            <div>
              <h1 className="text-2xl font-semibold text-white">
                Administradores
              </h1>

              <p className="mt-1 text-sm text-white/70">
                Gerencie os cadastros e os acessos administrativos.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={carregarAdministradores}
            disabled={carregando}
            title="Atualizar lista de administradores"
            aria-label="Atualizar lista de administradores"
            onMouseEnter={(evento) =>
              mostrarTooltipAcao(evento, "Atualizar lista de administradores")
            }
            onMouseLeave={ocultarTooltipAcao}
            onFocus={(evento) =>
              mostrarTooltipAcao(evento, "Atualizar lista de administradores")
            }
            onBlur={ocultarTooltipAcao}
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

        <div className="flex items-start gap-3 rounded-xl border border-[#6F9272]/25 bg-[#6F9272]/10 p-4">
          <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-[#9BC5A0]" />

          <p className="text-sm leading-6 text-white/75">
            O primeiro administrador é criado junto com o cadastro
            do condomínio. Na tela de Condomínios, informe o nome
            e o e-mail do responsável administrativo. Os acessos
            criados aparecerão automaticamente nesta listagem.
          </p>
        </div>
      </header>

      {/* MENSAGEM DE ERRO */}

      {erro &&
        !adminEditando &&
        !adminParaAlterarStatus &&
        !adminParaExcluir && (
          <div className="flex items-start gap-3 rounded-xl border border-red-300/20 bg-red-400/10 p-4 text-sm text-red-200">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{erro}</span>
          </div>
        )}

      {/* MENSAGEM DE SUCESSO */}

      {sucesso && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-300/20 bg-emerald-400/10 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{sucesso}</span>
        </div>
      )}

      {/* INDICADORES */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {indicadores.map((item) => {
          const Icon = item.icon;

          return (
            <article
              key={item.titulo}
              className="
                rounded-2xl
                border border-white/15
                bg-white/[0.08]
                p-5
                shadow-[0_12px_35px_rgba(0,0,0,0.06)]
                backdrop-blur-xl
              "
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
            </article>
          );
        })}
      </section>

      {/* LISTAGEM */}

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
              Cadastro de administradores
            </h2>

            <p className="mt-1 text-sm text-white/65">
              Consulte os dados e acompanhe o status das contas.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />

              <input
                type="search"
                value={pesquisa}
                onChange={(event) =>
                  setPesquisa(event.target.value)
                }
                placeholder="Buscar administrador..."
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
              <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60" />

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
                <option value="Excluído">Excluídos</option>
              </select>
            </div>
          </div>
        </div>

        {/* TABELA */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1020px] text-left">
            <thead className="bg-white/[0.04]">
              <tr className="text-xs uppercase tracking-wider text-white/60">
                <th className="px-5 py-4 font-medium">
                  Administrador
                </th>

                <th className="px-5 py-4 font-medium">
                  Telefone
                </th>

                <th className="px-5 py-4 font-medium">
                  Condomínio
                </th>

                <th className="px-5 py-4 font-medium">
                  Perfil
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
                filtrados.map((admin) => {
                  const IconeStatus = admin.ativo
                    ? UserX
                    : UserCheck;

                  return (
                    <tr
                      key={admin.id}
                      className="transition-colors hover:bg-white/[0.04]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6F9272]/20">
                            <Building2 className="h-5 w-5 text-[#9BC5A0]" />
                          </div>

                          <div>
                            <p className="font-medium text-white">
                              {admin.nome}
                            </p>

                            <p className="mt-1 text-sm text-white/60">
                              {admin.email || "Sem e-mail cadastrado"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-white/75">
                        {admin.telefone || "Não informado"}
                      </td>

                      <td className="px-5 py-4 text-sm text-white/75">
                        {admin.condominio}
                      </td>

                      <td className="px-5 py-4 text-sm text-white/75">
                        {admin.perfilLabel}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`
                            inline-flex rounded-full px-3 py-1
                            text-xs font-medium
                            ${
                              admin.excluido
                                ? "bg-amber-400/15 text-amber-200"
                                : admin.ativo
                                  ? "bg-emerald-400/15 text-emerald-300"
                                  : "bg-red-400/15 text-red-300"
                            }
                          `}
                        >
                          {admin.excluido ? "Excluído" : admin.ativo ? "Ativo" : "Inativo"}
                        </span>
                        {admin.excluido && (
                          <p className="mt-2 text-xs text-white/55">
                            {admin.restaurarAte
                              ? `Restaurar até ${formatarData(admin.restaurarAte)} · ${obterDiasRestantes(admin)} dia(s)`
                              : "Prazo de restauração não identificado"}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            title="Visualizar os dados deste administrador"
                            aria-label="Visualizar os dados deste administrador"
                            onMouseEnter={(evento) =>
                              mostrarTooltipAcao(evento, "Visualizar os dados deste administrador")
                            }
                            onMouseLeave={ocultarTooltipAcao}
                            onFocus={(evento) =>
                              mostrarTooltipAcao(evento, "Visualizar os dados deste administrador")
                            }
                            onBlur={ocultarTooltipAcao}
                            onClick={() => visualizarAdministrador(admin)}
                            className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {admin.excluido ? (
                            <button
                              type="button"
                              title="Restaurar administrador dentro do prazo de seis meses"
                              aria-label="Restaurar administrador dentro do prazo de seis meses"
                              onMouseEnter={(evento) =>
                                mostrarTooltipAcao(evento, "Restaurar a conta excluída dentro do prazo de seis meses")
                              }
                              onMouseLeave={ocultarTooltipAcao}
                              onFocus={(evento) =>
                                mostrarTooltipAcao(evento, "Restaurar a conta excluída dentro do prazo de seis meses")
                              }
                              onBlur={ocultarTooltipAcao}
                              disabled={restaurando === admin.id || !admin.excluidoVisivel}
                              onClick={() => restaurarAdministrador(admin)}
                              className="rounded-lg p-2 text-emerald-300/80 transition hover:bg-emerald-400/10 hover:text-emerald-200 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {restaurando === admin.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <RotateCcw className="h-4 w-4" />
                              )}
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                title="Editar os dados cadastrais deste administrador"
                                aria-label="Editar os dados cadastrais deste administrador"
                                onMouseEnter={(evento) =>
                                  mostrarTooltipAcao(evento, "Editar os dados cadastrais deste administrador")
                                }
                                onMouseLeave={ocultarTooltipAcao}
                                onFocus={(evento) =>
                                  mostrarTooltipAcao(evento, "Editar os dados cadastrais deste administrador")
                                }
                                onBlur={ocultarTooltipAcao}
                                onClick={() => editarAdministrador(admin)}
                                className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                title="Enviar link de redefinição de senha por e-mail"
                                aria-label="Enviar link de redefinição de senha por e-mail"
                                onMouseEnter={(evento) =>
                                  mostrarTooltipAcao(evento, "Enviar link de redefinição de senha por e-mail")
                                }
                                onMouseLeave={ocultarTooltipAcao}
                                onFocus={(evento) =>
                                  mostrarTooltipAcao(evento, "Enviar link de redefinição de senha por e-mail")
                                }
                                onBlur={ocultarTooltipAcao}
                                disabled={
                                  enviandoSenha === admin.id ||
                                  !admin.ativo
                                }
                                onClick={() => redefinirSenha(admin)}
                                className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
                              >
                                {enviandoSenha === admin.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <KeyRound className="h-4 w-4" />
                                )}
                              </button>

                              <button
                                type="button"
                                title={
                                  admin.ativo
                                    ? "Inativar o acesso deste administrador"
                                    : "Reativar o acesso deste administrador"
                                }
                                aria-label={
                                  admin.ativo
                                    ? "Inativar o acesso deste administrador"
                                    : "Reativar o acesso deste administrador"
                                }
                                onMouseEnter={(evento) =>
                                  mostrarTooltipAcao(
                                    evento,
                                    admin.ativo
                                      ? "Inativar o acesso deste administrador"
                                      : "Reativar o acesso deste administrador"
                                  )
                                }
                                onMouseLeave={ocultarTooltipAcao}
                                onFocus={(evento) =>
                                  mostrarTooltipAcao(
                                    evento,
                                    admin.ativo
                                      ? "Inativar o acesso deste administrador"
                                      : "Reativar o acesso deste administrador"
                                  )
                                }
                                onBlur={ocultarTooltipAcao}
                                disabled={alterandoStatus}
                                onClick={() => abrirAlteracaoStatus(admin)}
                                className={`
                                  rounded-lg p-2 transition
                                  disabled:cursor-not-allowed disabled:opacity-40
                                  ${
                                    admin.ativo
                                      ? "text-red-300/80 hover:bg-red-400/10 hover:text-red-200"
                                      : "text-emerald-300/80 hover:bg-emerald-400/10 hover:text-emerald-200"
                                  }
                                `}
                              >
                                <IconeStatus className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                title="Excluir logicamente e manter a restauração disponível por seis meses"
                                aria-label="Excluir administrador com possibilidade de restauração por seis meses"
                                onMouseEnter={(evento) =>
                                  mostrarTooltipAcao(evento, "Excluir logicamente: bloquear o acesso e permitir restauração por seis meses")
                                }
                                onMouseLeave={ocultarTooltipAcao}
                                onFocus={(evento) =>
                                  mostrarTooltipAcao(evento, "Excluir logicamente: bloquear o acesso e permitir restauração por seis meses")
                                }
                                onBlur={ocultarTooltipAcao}
                                onClick={() => {
                                  setErro("");
                                  setSucesso("");
                                  setAdminParaExcluir(admin);
                                }}
                                className="rounded-lg p-2 text-red-300/80 transition hover:bg-red-400/10 hover:text-red-200"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

              {carregando && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#9BC5A0]" />

                    <p className="mt-3 text-sm text-white/65">
                      Carregando administradores...
                    </p>
                  </td>
                </tr>
              )}

              {!carregando && filtrados.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <Users className="mx-auto h-8 w-8 text-white/40" />

                    <p className="mt-3 font-medium text-white">
                      Nenhum administrador encontrado
                    </p>

                    <p className="mx-auto mt-1 max-w-md text-sm text-white/55">
                      Quando você cadastrar um condomínio e informar
                      o responsável administrativo, o acesso criado
                      aparecerá automaticamente aqui.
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
              : `${filtrados.length} registro(s) exibido(s) · ${total} conta(s) ativa(s) ou inativa(s) no total`}
          </p>
        </footer>
      </section>

      {/* =====================================================
          MODAL DE VISUALIZAÇÃO
      ===================================================== */}

      {adminVisualizado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            className="my-auto w-full max-w-lg rounded-2xl border border-white/15 bg-[#26382F] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Administrador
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

            <div className="mt-6 space-y-5">
              <div>
                <p className="text-xs text-white/55">Nome</p>
                <p className="mt-1 font-medium text-white">
                  {adminVisualizado.nome}
                </p>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#9BC5A0]" />

                <div className="min-w-0">
                  <p className="text-xs text-white/55">E-mail</p>
                  <p className="mt-1 break-all text-white">
                    {adminVisualizado.email || "Não informado"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#9BC5A0]" />

                <div>
                  <p className="text-xs text-white/55">Telefone</p>
                  <p className="mt-1 text-white">
                    {adminVisualizado.telefone || "Não informado"}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-white/55">Condomínio</p>
                <p className="mt-1 text-white">
                  {adminVisualizado.condominio}
                </p>
              </div>

              <div>
                <p className="text-xs text-white/55">Perfil</p>
                <p className="mt-1 text-white">
                  {adminVisualizado.perfilLabel}
                </p>
              </div>

              <div>
                <p className="text-xs text-white/55">Status</p>
                <p
                  className={`mt-1 font-medium ${
                    adminVisualizado.excluido
                      ? "text-amber-200"
                      : adminVisualizado.ativo
                        ? "text-emerald-300"
                        : "text-red-300"
                  }`}
                >
                  {adminVisualizado.excluido
                    ? "Excluído"
                    : adminVisualizado.ativo
                      ? "Ativo"
                      : "Inativo"}
                </p>
              </div>

              {adminVisualizado.excluido && (
                <div>
                  <p className="text-xs text-white/55">Prazo para restauração</p>
                  <p className="mt-1 text-white">
                    {adminVisualizado.restaurarAte
                      ? `${formatarData(adminVisualizado.restaurarAte)} (${obterDiasRestantes(adminVisualizado)} dia(s) restantes)`
                      : "Não foi possível identificar o prazo."}
                  </p>
                </div>
              )}
            </div>

            {adminVisualizado.excluido && (
              <button
                type="button"
                onClick={() => restaurarAdministrador(adminVisualizado)}
                disabled={
                  restaurando === adminVisualizado.id ||
                  !adminVisualizado.excluidoVisivel
                }
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6F9272] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#5C7D60] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {restaurando === adminVisualizado.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                Restaurar administrador
              </button>
            )}

            <button
              type="button"
              onClick={fecharModais}
              className="mt-7 w-full rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              Fechar
            </button>
          </section>
        </div>
      )}

      {/* =====================================================
          MODAL DE EDIÇÃO
      ===================================================== */}

      {adminEditando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            className="my-auto w-full max-w-lg rounded-2xl border border-white/15 bg-[#26382F] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  Editar administrador
                </h2>

                <p className="mt-1 text-sm text-white/60">
                  Altere os dados cadastrais desta conta.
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
                  className="w-full rounded-xl border border-white/15 bg-white/[0.08] px-4 py-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-[#6F9272]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-white">
                  E-mail de acesso
                </label>

                <input
                  type="email"
                  value={formulario.email}
                  onChange={(event) =>
                    alterarCampo("email", event.target.value)
                  }
                  required
                  disabled={salvando}
                  className="w-full rounded-xl border border-white/15 bg-white/[0.08] px-4 py-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-[#6F9272]"
                />

                <p className="mt-1 text-xs text-white/50">
                  O novo e-mail será atualizado também na conta
                  de autenticação do Firebase.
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
                  className="w-full rounded-xl border border-white/15 bg-white/[0.08] px-4 py-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-[#6F9272]"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-white">
                  Condomínio
                </label>

                <input
                  type="text"
                  value={adminEditando.condominio || ""}
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white/55 outline-none"
                />
              </div>

              <label className="flex items-center justify-between gap-4 rounded-xl border border-white/15 bg-white/[0.06] p-4">
                <div>
                  <p className="text-sm font-medium text-white">
                    Conta ativa
                  </p>

                  <p className="mt-1 text-xs text-white/55">
                    Permite ou bloqueia o acesso deste administrador.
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
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6F9272] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#5C7D60] disabled:cursor-not-allowed disabled:opacity-60"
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

      {/* =====================================================
          MODAL DE INATIVAÇÃO OU REATIVAÇÃO
      ===================================================== */}

      {adminParaAlterarStatus && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="titulo-status-admin"
            className="my-auto w-full max-w-md rounded-2xl border border-white/15 bg-[#26382F] p-6 shadow-2xl"
          >
            <div className="flex items-start gap-4">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                  adminParaAlterarStatus.ativo
                    ? "bg-red-400/10"
                    : "bg-emerald-400/10"
                }`}
              >
                {adminParaAlterarStatus.ativo ? (
                  <UserX className="h-6 w-6 text-red-300" />
                ) : (
                  <UserCheck className="h-6 w-6 text-emerald-300" />
                )}
              </div>

              <div>
                <h2
                  id="titulo-status-admin"
                  className="text-xl font-semibold text-white"
                >
                  {adminParaAlterarStatus.ativo
                    ? "Inativar administrador?"
                    : "Reativar administrador?"}
                </h2>

                <p className="mt-2 text-sm leading-6 text-white/70">
                  {adminParaAlterarStatus.ativo
                    ? "O administrador perderá o acesso à plataforma, mas seu cadastro e histórico continuarão preservados."
                    : "O acesso do administrador será restaurado, utilizando a mesma conta e o mesmo cadastro."}
                </p>

                <p className="mt-3 break-words font-semibold text-white">
                  {adminParaAlterarStatus.nome}
                </p>

                <p className="mt-1 break-all text-sm text-white/60">
                  {adminParaAlterarStatus.email}
                </p>
              </div>
            </div>

            <div
              className={`mt-5 rounded-xl border p-4 ${
                adminParaAlterarStatus.ativo
                  ? "border-red-300/15 bg-red-400/[0.06]"
                  : "border-emerald-300/15 bg-emerald-400/[0.06]"
              }`}
            >
              <p className="text-sm leading-6 text-white/80">
                {adminParaAlterarStatus.ativo
                  ? "Nenhum dado será apagado. O cadastro continuará aparecendo na lista de administradores, com status Inativo, e poderá ser reativado posteriormente."
                  : "O cadastro original, o UID, o condomínio vinculado e o histórico serão mantidos."}
              </p>
            </div>

            {erro && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-300/20 bg-red-400/10 p-3 text-sm text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{erro}</span>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={fecharAlteracaoStatus}
                disabled={alterandoStatus}
                className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={confirmarAlteracaoStatus}
                disabled={alterandoStatus}
                className={`
                  inline-flex items-center justify-center gap-2
                  rounded-xl px-5 py-3
                  text-sm font-semibold text-white
                  transition disabled:cursor-not-allowed disabled:opacity-60
                  ${
                    adminParaAlterarStatus.ativo
                      ? "bg-red-500/80 hover:bg-red-500"
                      : "bg-[#6F9272] hover:bg-[#5C7D60]"
                  }
                `}
              >
                {alterandoStatus ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Atualizando...
                  </>
                ) : adminParaAlterarStatus.ativo ? (
                  <>
                    <UserX className="h-4 w-4" />
                    Inativar conta
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4" />
                    Reativar conta
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* =====================================================
          MODAL DE EXCLUSÃO LÓGICA
      ===================================================== */}

      {adminParaExcluir && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="titulo-exclusao-admin"
            className="my-auto w-full max-w-md rounded-2xl border border-white/15 bg-[#26382F] p-6 shadow-2xl"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-400/10">
                <Trash2 className="h-6 w-6 text-red-300" />
              </div>

              <div>
                <h2
                  id="titulo-exclusao-admin"
                  className="text-xl font-semibold text-white"
                >
                  Excluir administrador?
                </h2>
                <p className="mt-2 text-sm leading-6 text-white/70">
                  O acesso será bloqueado e o cadastro sairá da operação. O UID, o perfil e o histórico permanecerão preservados no Firebase.
                </p>
                <p className="mt-3 break-words font-semibold text-white">
                  {adminParaExcluir.nome}
                </p>
                <p className="mt-1 break-all text-sm text-white/60">
                  {adminParaExcluir.email}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-amber-300/15 bg-amber-400/[0.06] p-4">
              <p className="text-sm leading-6 text-white/80">
                A conta ficará na lista de excluídos por seis meses. Durante esse prazo, será possível restaurar o mesmo cadastro. Depois, ela deixará de aparecer nesta tela, mas continuará preservada no Firebase para auditoria.
              </p>
            </div>

            {erro && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-300/20 bg-red-400/10 p-3 text-sm text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{erro}</span>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => !excluindo && setAdminParaExcluir(null)}
                disabled={excluindo}
                className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarExclusao}
                disabled={excluindo}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500/85 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {excluindo ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Excluindo...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Confirmar exclusão
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      )}

      {tooltipAcao && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-[200] -translate-x-1/2 rounded-lg border border-white/15 bg-[#17251F] px-3 py-2 text-xs font-medium leading-4 text-white shadow-2xl"
          style={{
            top: tooltipAcao.topo,
            left: tooltipAcao.esquerda,
          }}
        >
          {tooltipAcao.texto}
        </div>
      )}
    </main>
  );
}
