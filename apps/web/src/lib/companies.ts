export interface CompanyExam {
  id: string;
  companySlug: string;
  title: string;
  status: "Live" | "Scheduled" | "Closed";
  window: string;
  duration: string;
  enrolled: number;
  passed: number;
  security: string;
}

export interface CompanyRecord {
  id: string;
  name: string;
  slug: string;
  accentColor: string;
  managers: number;
  candidates: number;
  passRate: string;
  status: "Active" | "Suspended";
}

export const COMPANIES: CompanyRecord[] = [];
export const COMPANY_EXAMS: CompanyExam[] = [];

export function getCompanyBySlug(slug?: string | null): CompanyRecord | null {
  if (!slug) return COMPANIES[0] ?? null;
  return COMPANIES.find((c) => c.slug === slug) ?? null;
}

export function getExamsForCompany(companySlug: string): CompanyExam[] {
  return COMPANY_EXAMS.filter((exam) => exam.companySlug === companySlug);
}
