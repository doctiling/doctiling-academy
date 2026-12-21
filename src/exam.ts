import { api } from "./auth";

/** Spec 003: what /api/exam and /api/certificates answer (the server grades; the browser never sees answers). */
export interface Certificate { code: string; pathwayId: string; pathwayTitle: string; name: string; issuedAt: number }
export interface ExamResult { attempt: string; correct: number; total: number; passed: boolean; review: string[]; submittedAt: number | null }
export interface ExamStatus {
  pathway: string;
  size: number;
  minutes: number;
  passPercent: number;
  missing: string[];
  open: { id: string } | null;
  passed: boolean;
  last: ExamResult | null;
  nextAttemptAt: number | null;
  certificate: Certificate | null;
  name: string;
}
export interface ExamQuestion { id: string; lesson: string; question: string; options: string[] }
export interface ExamAttempt { id: string; pathway: string; deadlineAt: number; now: number; questions: ExamQuestion[]; answers: Record<string, number> }

export const examStatus = (pathway: string) => api<ExamStatus>(`/api/exam?pathway=${encodeURIComponent(pathway)}`);
export const startExam = (pathway: string) =>
  api<{ attempt: ExamAttempt }>("/api/exam", { method: "POST", body: JSON.stringify({ pathway, action: "start" }) });
export const saveAnswers = (pathway: string, attempt: string, answers: Record<string, number>) =>
  api<{ ok: true }>("/api/exam", { method: "POST", body: JSON.stringify({ pathway, action: "answer", attempt, answers }) });
export const submitExam = (pathway: string, attempt: string, answers: Record<string, number>) =>
  api<{ result: ExamResult; status: ExamStatus }>("/api/exam", { method: "POST", body: JSON.stringify({ pathway, action: "submit", attempt, answers }) });
export const issueCertificate = (pathway: string, name: string) =>
  api<{ certificate: Certificate }>("/api/certificates", { method: "POST", body: JSON.stringify({ pathway, name }) });
export const myCertificates = () => api<{ certificates: Certificate[] }>("/api/certificates");

export const certificateUrl = (code: string) => `/certificados/${code}`;

export function whenText(ms: number): string {
  return new Date(ms).toLocaleString("es", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}
