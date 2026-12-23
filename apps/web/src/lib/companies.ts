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

export const COMPANIES: CompanyRecord[] = [
  {
    id: "comp-1",
    name: "Narinci Academy",
    slug: "narinci-academy",
    accentColor: "#f05a1a",
    managers: 4,
    candidates: 144,
    passRate: "81.4%",
    status: "Active",
  },
  {
    id: "comp-2",
    name: "Caspian Tech Corp",
    slug: "caspian-tech",
    accentColor: "#2563eb",
    managers: 2,
    candidates: 86,
    passRate: "76.2%",
    status: "Active",
  },
];

export const COMPANY_EXAMS: CompanyExam[] = [
  {
    id: "exam-backend-2026",
    companySlug: "narinci-academy",
    title: "Backend Engineering Certification",
    status: "Live",
    window: "2026-12-24 14:00 - 16:00",
    duration: "60 min",
    enrolled: 48,
    passed: 39,
    security: "Kiosk + No Alt+Tab",
  },
  {
    id: "exam-data-2026",
    companySlug: "narinci-academy",
    title: "SQL & Data Reliability Assessment",
    status: "Closed",
    window: "2026-12-18 09:00 - 11:00",
    duration: "60 min",
    enrolled: 64,
    passed: 49,
    security: "Kiosk + Results Hidden",
  },
  {
    id: "exam-security-101",
    companySlug: "caspian-tech",
    title: "Information Security Fundamentals",
    status: "Scheduled",
    window: "2026-12-25 10:00 - 12:00",
    duration: "45 min",
    enrolled: 32,
    passed: 0,
    security: "Kiosk + Shuffled",
  },
  {
    id: "exam-cloud-ops",
    companySlug: "caspian-tech",
    title: "Cloud Infrastructure Readiness",
    status: "Live",
    window: "2026-12-24 13:00 - 15:00",
    duration: "60 min",
    enrolled: 54,
    passed: 41,
    security: "Kiosk + No Alt+Tab",
  },
];

export function getCompanyBySlug(slug?: string | null): CompanyRecord {
  return COMPANIES.find((c) => c.slug === slug) ?? COMPANIES[0];
}

export function getExamsForCompany(companySlug: string): CompanyExam[] {
  return COMPANY_EXAMS.filter((exam) => exam.companySlug === companySlug);
}
