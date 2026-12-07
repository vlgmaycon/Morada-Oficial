
import { useEffect, useState } from "react";

import {
  Building2,
  MapPin,
  Home,
  Car,
  Save,
  UserRound,
  Mail,
  Phone,
  MapPinned,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

const AREAS_COMUNS = [
  "Piscina",
  "Academia",
  "Salão de festas",
  "Churrasqueira",
  "Playground",
  "Quadra esportiva",
];

const FORMULARIO_INICIAL = {
  nome: "",
  documento: "",
  telefone: "",
  email: "",
  nomeResponsavelAdmin: "",
  emailResponsavelAdmin: "",
  cep: "",
  endereco: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",
  pais: "Brasil",
  blocos: "",
  apartamentos: "",
  vagasGaragem: "",
  vagasVisitantes: "",
  areasComuns: [],
  ativo: true,
};

const INPUT_CLASS =
  "w-full rounded-xl border border-[#E5E0D7] bg-[#FFFEFC] px-4 py-3 text-sm text-[#394238] outline-none transition placeholder:text-[#A1A197] focus:border-[#71896F] focus:ring-4 focus:ring-[#71896F]/10 disabled:cursor-not-allowed disabled:bg-[#F3F1EB] disabled:opacity-70";

function somenteNumeros(valor = "") {
  return String(valor).replace(/\D/g, "");
}

function mascararCEP(valor) {
  const numeros = somenteNumeros(valor).slice(0, 8);
  return numeros.length > 5
    ? `${numeros.slice(0, 5)}-${numeros.slice(5)}`
    : numeros;
}

function mascararTelefone(valor) {
  const numero = somenteNumeros(valor).slice(0, 11);

  if (numero.length <= 2) return numero;
  if (numero.length <= 6) return `(${numero.slice(0, 2)}) ${numero.slice(2)}`;
  if (numero.length <= 10) {
    return `(${numero.slice(0, 2)}) ${numero.slice(2, 6)}-${numero.slice(6)}`;
  }

  return `(${numero.slice(0, 2)}) ${numero.slice(2, 7)}-${numero.slice(7)}`;
}

function mascararDocumento(valor) {
  const numero = somenteNumeros(valor).slice(0, 14);

  if (numero.length <= 11) {
    if (numero.length <= 3) return numero;
    if (numero.length <= 6) return `${numero.slice(0, 3)}.${numero.slice(3)}`;
    if (numero.length <= 9) {
      return `${numero.slice(0, 3)}.${numero.slice(3, 6)}.${numero.slice(6)}`;
    }
    return `${numero.slice(0, 3)}.${numero.slice(3, 6)}.${numero.slice(6, 9)}-${numero.slice(9)}`;
  }

  if (numero.length <= 2) return numero;
  if (numero.length <= 5) return `${numero.slice(0, 2)}.${numero.slice(2)}`;
  if (numero.length <= 8) return `${numero.slice(0, 2)}.${numero.slice(2, 5)}.${numero.slice(5)}`;
  if (numero.length <= 12) {
    return `${numero.slice(0, 2)}.${numero.slice(2, 5)}.${numero.slice(5, 8)}/${numero.slice(8)}`;
  }
  return `${numero.slice(0, 2)}.${numero.slice(2, 5)}.${numero.slice(5, 8)}/${numero.slice(8, 12)}-${numero.slice(12)}`;
}

export default function CondominioForm({
  initialData = null,
  onSubmit,
  onCancel,
  salvando = false,
}) {
  const [dados, setDados] = useState(FORMULARIO_INICIAL);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [mensagemCep, setMensagemCep] = useState("");

  useEffect(() => {
    if (!initialData) {
      setDados({ ...FORMULARIO_INICIAL, areasComuns: [] });
      setMensagemCep("");
      return;
    }

    setDados({
      ...FORMULARIO_INICIAL,
      ...initialData,
      nomeResponsavelAdmin: initialData.nomeResponsavelAdmin || "",
      emailResponsavelAdmin: initialData.emailResponsavelAdmin || "",
      cep: initialData.cep ? mascararCEP(String(initialData.cep)) : "",
      telefone: initialData.telefone ? mascararTelefone(String(initialData.telefone)) : "",
      documento: initialData.documento ? mascararDocumento(String(initialData.documento)) : "",
      areasComuns: Array.isArray(initialData.areasComuns)
        ? initialData.areasComuns
        : [],
    });
    setMensagemCep("");
  }, [initialData]);

  async function buscarCEP(cepDigitado) {
    const cep = somenteNumeros(cepDigitado);
    if (cep.length !== 8) return;

    try {
      setBuscandoCep(true);
      setMensagemCep("");

      const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      if (!resposta.ok) throw new Error("Não foi possível consultar o CEP.");

      const endereco = await resposta.json();
      if (endereco.erro) {
        setMensagemCep("CEP não encontrado. Confira os números ou preencha o endereço manualmente.");
        return;
      }

      setDados((atual) => ({
        ...atual,
        endereco: endereco.logradouro || atual.endereco,
        bairro: endereco.bairro || atual.bairro,
        cidade: endereco.localidade || atual.cidade,
        estado: endereco.uf || atual.estado,
        pais: "Brasil",
      }));
      setMensagemCep("Endereço localizado e preenchido automaticamente.");
    } catch (erro) {
      console.error("Erro ao buscar CEP:", erro);
      setMensagemCep("Não foi possível consultar o CEP agora. Você pode preencher o endereço manualmente.");
    } finally {
      setBuscandoCep(false);
    }
  }

  function alterarCampo(event) {
    const { name, value, type, checked } = event.target;
    let novoValor = value;

    if (name === "cep") novoValor = mascararCEP(value);
    if (name === "telefone") novoValor = mascararTelefone(value);
    if (name === "documento") novoValor = mascararDocumento(value);

    setDados((atual) => ({
      ...atual,
      [name]: type === "checkbox" ? checked : novoValor,
    }));

    if (name === "cep") {
      setMensagemCep("");
      if (somenteNumeros(novoValor).length === 8) buscarCEP(novoValor);
    }
  }

  function alternarArea(area) {
    setDados((atual) => {
      const existe = atual.areasComuns.includes(area);
      return {
        ...atual,
        areasComuns: existe
          ? atual.areasComuns.filter((item) => item !== area)
          : [...atual.areasComuns, area],
      };
    });
  }

  function enviar(event) {
    event.preventDefault();

    onSubmit?.({
      ...dados,
      nome: String(dados.nome || "").trim(),
      nomeResponsavelAdmin: String(dados.nomeResponsavelAdmin || "").trim(),
      email: String(dados.email || "").trim().toLowerCase(),
      emailResponsavelAdmin: String(dados.emailResponsavelAdmin || "").trim().toLowerCase(),
      cep: somenteNumeros(dados.cep),
      telefone: somenteNumeros(dados.telefone),
      documento: somenteNumeros(dados.documento),
      blocos: Number(dados.blocos || 0),
      apartamentos: Number(dados.apartamentos || 0),
      vagasGaragem: Number(dados.vagasGaragem || 0),
      vagasVisitantes: Number(dados.vagasVisitantes || 0),
    });
  }

  const modoEdicao = Boolean(initialData?.id);

  return (
    <form
      onSubmit={enviar}
      className="overflow-hidden rounded-[25px] border border-[#EAE4DB] bg-white shadow-[0_8px_28px_rgba(55,55,45,0.045)]"
    >
      <div className="border-b border-[#EEE9E1] bg-gradient-to-r from-[#F8F7F1] to-[#FDFBF7] px-5 py-5 sm:px-7">
        <div className="flex items-start gap-3">
          <Building2
            size={25}
            strokeWidth={1.8}
            className="mt-1 shrink-0 text-[#657D62]"
          />

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#84917F]">
              Cadastro de empreendimento
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#30382F] sm:text-xl">
              {modoEdicao ? "Editar condomínio" : "Novo condomínio"}
            </h2>
            <p className="mt-1 text-sm leading-5 text-[#85877E]">
              {modoEdicao
                ? "Atualize as informações mantendo os vínculos e históricos existentes."
                : "Preencha os dados do empreendimento e do responsável administrativo."}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-8 p-5 sm:p-7">
        <section>
          <SectionHeader icon={Building2} title="Dados do condomínio" />
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input label="Nome do condomínio" name="nome" value={dados.nome} onChange={alterarCampo} icon={Building2} required />
            <Input label="CPF / CNPJ" name="documento" value={dados.documento} onChange={alterarCampo} placeholder="000.000.000-00" />
            <Input label="Telefone" name="telefone" value={dados.telefone} onChange={alterarCampo} placeholder="(00) 00000-0000" icon={Phone} />
            <Input label="E-mail do condomínio" name="email" type="email" value={dados.email} onChange={alterarCampo} placeholder="contato@condominio.com.br" icon={Mail} />
          </div>
        </section>

        <section className="border-t border-[#EEE9E1] pt-7">
          <SectionHeader icon={UserRound} title="Responsável administrativo" />
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input label="Nome do responsável" name="nomeResponsavelAdmin" value={dados.nomeResponsavelAdmin} onChange={alterarCampo} placeholder="Nome completo do administrador" icon={UserRound} required />
            <Input label="E-mail do responsável" name="emailResponsavelAdmin" type="email" value={dados.emailResponsavelAdmin} onChange={alterarCampo} placeholder="responsavel@exemplo.com" icon={Mail} required />
          </div>
          <p className="mt-3 rounded-xl bg-[#F8F6F1] px-4 py-3 text-xs leading-5 text-[#85877E]">
            Esse e-mail será utilizado para configurar o acesso administrativo e pode ser diferente do e-mail geral do condomínio.
          </p>
        </section>

        <section className="border-t border-[#EEE9E1] pt-7">
          <SectionHeader icon={MapPin} title="Localização" />
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Input label="CEP" name="cep" value={dados.cep} onChange={alterarCampo} placeholder="00000-000" icon={MapPinned} disabled={buscandoCep} />
              {buscandoCep && (
                <p className="mt-2 flex items-center gap-2 text-xs text-[#71896F]">
                  <LoaderCircle size={13} className="animate-spin" /> Consultando CEP...
                </p>
              )}
              {!buscandoCep && mensagemCep && (
                <p className="mt-2 text-xs leading-5 text-[#71896F]">{mensagemCep}</p>
              )}
            </div>
            <Input label="Endereço / Logradouro" name="endereco" value={dados.endereco} onChange={alterarCampo} disabled={buscandoCep} />
            <Input label="Número" name="numero" value={dados.numero} onChange={alterarCampo} />
            <Input label="Complemento" name="complemento" value={dados.complemento} onChange={alterarCampo} />
            <Input label="Bairro" name="bairro" value={dados.bairro} onChange={alterarCampo} />
            <Input label="Cidade" name="cidade" value={dados.cidade} onChange={alterarCampo} />
            <Input label="Estado" name="estado" value={dados.estado} onChange={alterarCampo} />
            <Input label="País" name="pais" value={dados.pais} onChange={alterarCampo} />
          </div>
        </section>

        <section className="border-t border-[#EEE9E1] pt-7">
          <SectionHeader icon={Home} title="Estrutura do empreendimento" />
          <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Input label="Blocos" name="blocos" type="number" min="0" value={dados.blocos} onChange={alterarCampo} icon={Building2} />
            <Input label="Apartamentos" name="apartamentos" type="number" min="0" value={dados.apartamentos} onChange={alterarCampo} icon={Home} />
            <Input label="Vagas de garagem" name="vagasGaragem" type="number" min="0" value={dados.vagasGaragem} onChange={alterarCampo} icon={Car} />
            <Input label="Vagas visitantes" name="vagasVisitantes" type="number" min="0" value={dados.vagasVisitantes} onChange={alterarCampo} icon={Car} />
          </div>
        </section>

        <section className="border-t border-[#EEE9E1] pt-7">
          <SectionHeader icon={Car} title="Áreas comuns" />
          <p className="mt-2 text-sm text-[#85877E]">Selecione os espaços disponíveis no condomínio.</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {AREAS_COMUNS.map((area) => {
              const ativa = dados.areasComuns.includes(area);
              return (
                <label
                  key={area}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                    ativa
                      ? "border-[#AFC1A8] bg-[#EEF2E9] font-semibold text-[#526D53]"
                      : "border-[#EAE4DB] bg-[#FFFEFC] text-[#60685D] hover:border-[#C9D7C5] hover:bg-[#FAF9F5]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={ativa}
                    onChange={() => alternarArea(area)}
                    className="h-4 w-4 accent-[#71896F]"
                  />
                  <span className="flex-1">{area}</span>
                  {ativa && <CheckCircle2 size={16} className="text-[#71896F]" />}
                </label>
              );
            })}
          </div>
        </section>

        <section className="border-t border-[#EEE9E1] pt-7">
          <label className="flex items-center justify-between gap-4 rounded-2xl border border-[#EAE4DB] bg-[#F8F6F1] px-4 py-4 sm:px-5">
            <div>
              <p className="text-sm font-semibold text-[#394238]">Condomínio ativo</p>
              <p className="mt-1 text-xs leading-5 text-[#85877E]">Permite que os usuários vinculados acessem a plataforma.</p>
            </div>
            <input
              type="checkbox"
              name="ativo"
              checked={dados.ativo}
              onChange={alterarCampo}
              className="h-5 w-5 shrink-0 accent-[#71896F]"
            />
          </label>
        </section>

        <div className="flex flex-col-reverse gap-3 border-t border-[#EEE9E1] pt-6 sm:flex-row sm:justify-end">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={salvando}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E4DED3] bg-white px-5 py-3 text-sm font-semibold text-[#60685D] transition hover:bg-[#F5F2EC] disabled:opacity-50"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={salvando || buscandoCep}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#E98536] px-6 py-3 text-sm font-semibold text-white shadow-[0_7px_18px_rgba(233,133,54,0.20)] transition hover:bg-[#D9782E] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {salvando ? (
              <LoaderCircle size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}
            {salvando ? "Salvando..." : modoEdicao ? "Salvar alterações" : "Cadastrar condomínio"}
          </button>
        </div>
      </div>
    </form>
  );
}

function SectionHeader({ icon: Icon, title }) {
  return (
    <div className="flex items-center gap-3">
      <Icon
        size={21}
        strokeWidth={1.8}
        className="shrink-0 text-[#71896F]"
      />

      <h3 className="text-base font-semibold text-[#30382F]">
        {title}
      </h3>
    </div>
  );
}

function Input({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder = "",
  disabled = false,
  icon: Icon,
  min,
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className="mb-2 block text-xs font-semibold text-[#62695E]">
        {label}{required && <span className="ml-1 text-[#D9823B]">*</span>}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-[#8B9788]"
            strokeWidth={1.8}
          />
        )}
        <input
          id={name}
          name={name}
          value={value ?? ""}
          onChange={onChange}
          type={type}
          required={required}
          placeholder={placeholder}
          disabled={disabled}
          min={min}
          className={`${INPUT_CLASS} ${Icon ? "pl-10" : ""}`}
        />
      </div>
    </div>
  );
}
