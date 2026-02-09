/**
 * Retorna o ID do estudante atual.
 * Hoje: lido do localStorage (gravado no registro).
 * Futuro: pode vir de GET /students/me ou do payload de auth.
 */

const STUDENT_ID_KEY = "talent_hub_student_id";

export function getStudentId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STUDENT_ID_KEY);
}

export function setStudentId(id: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STUDENT_ID_KEY, id);
}

export function clearStudentId(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STUDENT_ID_KEY);
}
