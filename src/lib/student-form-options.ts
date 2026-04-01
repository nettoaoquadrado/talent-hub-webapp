/** Opções para formulários de estudante e filtros de vagas (espelham constantes do backend). */

export const GENDER_OPTIONS = [
  { value: "cis_woman", label: "Mulher cis" },
  { value: "cis_man", label: "Homem cis" },
  { value: "trans_woman", label: "Mulher trans" },
  { value: "trans_man", label: "Homem trans" },
  { value: "non_binary_person", label: "Não binário" },
  { value: "other", label: "Outro" },
  { value: "prefer_not_to_answer", label: "Prefiro não responder" },
];

export const RACE_OPTIONS = [
  { value: "white", label: "Branca" },
  { value: "black", label: "Preta" },
  { value: "brown", label: "Parda" },
  { value: "yellow", label: "Amarela" },
  { value: "indigenous", label: "Indígena" },
  { value: "prefer_not_to_answer", label: "Prefiro não responder" },
];

export const GENDER_EXPRESSION_OPTIONS = [
  { value: "feminino", label: "Feminino" },
  { value: "masculino", label: "Masculino" },
  { value: "androgino", label: "Andrógino" },
  { value: "outro", label: "Outro" },
  { value: "prefiro_nao_responder", label: "Prefiro não responder" },
];

export const EDUCATION_LEVEL_OPTIONS = [
  { value: "nao_se_aplica", label: "Não se aplica" },
  { value: "ensino_fundamental", label: "Ensino fundamental" },
  { value: "ensino_medio", label: "Ensino médio" },
  { value: "ensino_medio_integrado_tecnico", label: "Ensino médio integrado técnico" },
  { value: "ensino_tecnico", label: "Ensino técnico" },
  { value: "ensino_superior", label: "Ensino superior" },
];

export const DEGREE_TYPE_OPTIONS = [
  { value: "ensino_fundamental", label: "Ensino fundamental" },
  { value: "ensino_medio", label: "Ensino médio" },
  { value: "bachelor", label: "Bacharelado" },
  { value: "licentiate", label: "Licenciatura" },
  { value: "technologist", label: "Tecnólogo" },
  { value: "master", label: "Mestrado" },
  { value: "phd", label: "Doutorado" },
  { value: "specialization", label: "Pós-graduação / MBA" },
];

export const EDUCATION_STATUS_OPTIONS = [
  { value: "in_progress", label: "Cursando" },
  { value: "completed", label: "Concluído" },
  { value: "paused", label: "Trancado" },
  { value: "incomplete", label: "Incompleto" },
];

const LANG_LABELS: Record<string, string> = {
  portuguese: "Português",
  english: "Inglês",
  spanish: "Espanhol",
  french: "Francês",
  german: "Alemão",
  italian: "Italiano",
  japanese: "Japonês",
  mandarin: "Mandarim",
  arabic: "Árabe",
  russian: "Russo",
  hindi: "Hindi",
  bengali: "Bengali",
  urdu: "Urdu",
  indonesian: "Indonésio",
  turkish: "Turco",
  korean: "Coreano",
  vietnamese: "Vietnamita",
  polish: "Polonês",
  dutch: "Holandês",
  greek: "Grego",
  romanian: "Romeno",
  thai: "Tailandês",
  swedish: "Sueco",
  hungarian: "Húngaro",
  czech: "Tcheco",
  finnish: "Finlandês",
  hebrew: "Hebraico",
  ukrainian: "Ucraniano",
  norwegian: "Norueguês",
  danish: "Dinamarquês",
  swahili: "Suaíli",
  filipino: "Filipino",
  malay: "Malaio",
  serbian: "Sérvio",
  croatian: "Croata",
  slovak: "Eslovaco",
  bulgarian: "Búlgaro",
  slovenian: "Esloveno",
  lithuanian: "Lituano",
  latvian: "Letão",
  estonian: "Estoniano",
  persian: "Persa",
};

export const LANGUAGE_OPTIONS = Object.entries(LANG_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const LANGUAGE_PROFICIENCY_OPTIONS = [
  { value: "basic", label: "Básico" },
  { value: "intermediate", label: "Intermediário" },
  { value: "advanced", label: "Avançado" },
  { value: "fluent", label: "Fluente" },
  { value: "native", label: "Nativo" },
];

export const SKILL_LEVEL_OPTIONS = [
  { value: "basic", label: "Básico" },
  { value: "intermediate", label: "Intermediário" },
  { value: "advanced", label: "Avançado" },
  { value: "expert", label: "Especialista" },
];

export const WORK_MODEL_OPTIONS = [
  { value: "remote", label: "Remoto" },
  { value: "hybrid", label: "Híbrido" },
  { value: "onsite", label: "Presencial" },
];

export const CONTRACT_TYPE_OPTIONS = [
  { value: "internship", label: "Estágio" },
  { value: "trainee", label: "Trainee" },
  { value: "clt", label: "CLT" },
  { value: "pj", label: "PJ" },
  { value: "volunteer", label: "Voluntário" },
  { value: "temporary", label: "Temporário" },
];

export const SENIORITY_OPTIONS = [
  { value: "intern", label: "Estagiário" },
  { value: "trainee", label: "Trainee" },
  { value: "junior", label: "Júnior" },
  { value: "mid", label: "Pleno" },
  { value: "senior", label: "Sênior" },
  { value: "lead", label: "Lead" },
  { value: "specialist", label: "Especialista" },
];

/** Status de vaga para filtros. */
export const JOB_OPENING_STATUS_OPTIONS = [
  { value: "open", label: "Aberta" },
  { value: "draft", label: "Rascunho" },
  { value: "closed", label: "Fechada" },
  { value: "on_hold", label: "Pausada" },
];

/** Tamanho de empresa (espelha backend company-size). */
export const COMPANY_SIZE_OPTIONS = [
  { value: "startup", label: "Startup" },
  { value: "small", label: "Pequena (1-50)" },
  { value: "medium", label: "Média (51-500)" },
  { value: "large", label: "Grande (501+)" },
  { value: "government", label: "Setor público" },
];

/** Benefícios para filtros de vagas. */
export const BENEFIT_OPTIONS = [
  { value: "meal_voucher", label: "Vale Refeição" },
  { value: "food_voucher", label: "Vale Alimentação" },
  { value: "health_insurance", label: "Plano de Saúde" },
  { value: "dental_insurance", label: "Plano Odontológico" },
  { value: "life_insurance", label: "Seguro de Vida" },
  { value: "gym_pass", label: "Gympass / Academia" },
  { value: "transport_voucher", label: "Vale Transporte" },
  { value: "parking", label: "Estacionamento" },
  { value: "fuel_allowance", label: "Auxílio Combustível" },
  { value: "remote_work", label: "Home Office" },
  { value: "hybrid_work", label: "Híbrido" },
  { value: "flexible_hours", label: "Horário Flexível" },
  { value: "birthday_off", label: "Folga no aniversário" },
  { value: "profit_sharing", label: "PLR / Bônus" },
  { value: "education_allowance", label: "Auxílio Educação" },
  { value: "childcare_assistance", label: "Auxílio Creche" },
];

/** Unidades federativas do Brasil (UF) para selects de estado. */
export const UF_OPTIONS = [
  { value: "AC", label: "Acre" },
  { value: "AL", label: "Alagoas" },
  { value: "AP", label: "Amapá" },
  { value: "AM", label: "Amazonas" },
  { value: "BA", label: "Bahia" },
  { value: "CE", label: "Ceará" },
  { value: "DF", label: "Distrito Federal" },
  { value: "ES", label: "Espírito Santo" },
  { value: "GO", label: "Goiás" },
  { value: "MA", label: "Maranhão" },
  { value: "MT", label: "Mato Grosso" },
  { value: "MS", label: "Mato Grosso do Sul" },
  { value: "MG", label: "Minas Gerais" },
  { value: "PA", label: "Pará" },
  { value: "PB", label: "Paraíba" },
  { value: "PR", label: "Paraná" },
  { value: "PE", label: "Pernambuco" },
  { value: "PI", label: "Piauí" },
  { value: "RJ", label: "Rio de Janeiro" },
  { value: "RN", label: "Rio Grande do Norte" },
  { value: "RS", label: "Rio Grande do Sul" },
  { value: "RO", label: "Rondônia" },
  { value: "RR", label: "Roraima" },
  { value: "SC", label: "Santa Catarina" },
  { value: "SP", label: "São Paulo" },
  { value: "SE", label: "Sergipe" },
  { value: "TO", label: "Tocantins" },
];
