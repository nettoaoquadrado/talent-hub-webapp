const VIA_CEP_URL = "https://viacep.com.br/ws";

interface ViaCepResponse {
  cep?: string;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean;
}

/** Formata até 8 dígitos como CEP: 00000-000 */
export function formatZipcode(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
}

/** Retorna apenas os dígitos do CEP (máx. 8). */
export function parseZipcode(value: string): string {
  return value.replace(/\D/g, "").slice(0, 8);
}

export interface AddressByCep {
  street: string;
  neighborhood: string;
  city: string;
  state: string;
}

/**
 * Busca endereço pelo CEP na API ViaCEP.
 * @param cep CEP com ou sem formatação (apenas 8 dígitos são considerados)
 * @returns Dados do endereço ou null se não encontrado/erro
 */
export async function fetchAddressByCep(
  cep: string
): Promise<AddressByCep | null> {
  const digits = cep.replace(/\D/g, "");
  if (digits.length !== 8) return null;
  const res = await fetch(`${VIA_CEP_URL}/${digits}/json/`);
  const data: ViaCepResponse = await res.json();
  if (data.erro || !data.logradouro) return null;
  return {
    street: data.logradouro ?? "",
    neighborhood: data.bairro ?? "",
    city: data.localidade ?? "",
    state: data.uf ?? "",
  };
}
