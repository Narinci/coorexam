import { describe, expect, it } from "vitest";
import { canCreateCompany, canCreateExam, canCreateUserWithRole } from "../src/roles";

describe("role permissions", () => {
  it("allows only superadmin and system_admin to create companies and exams", () => {
    expect(canCreateCompany("superadmin")).toBe(true);
    expect(canCreateCompany("system_admin")).toBe(true);
    expect(canCreateCompany("company_admin")).toBe(false);
    expect(canCreateCompany("candidate")).toBe(false);

    expect(canCreateExam("superadmin")).toBe(true);
    expect(canCreateExam("system_admin")).toBe(true);
    expect(canCreateExam("company_admin")).toBe(false);
    expect(canCreateExam("candidate")).toBe(false);
  });

  it("enforces unique superadmin and blocks system_admin from creating system_admins", () => {
    expect(canCreateUserWithRole("superadmin", "superadmin")).toBe(false);
    expect(canCreateUserWithRole("superadmin", "system_admin")).toBe(true);
    expect(canCreateUserWithRole("superadmin", "company_admin")).toBe(true);
    expect(canCreateUserWithRole("superadmin", "candidate")).toBe(true);

    expect(canCreateUserWithRole("system_admin", "superadmin")).toBe(false);
    expect(canCreateUserWithRole("system_admin", "system_admin")).toBe(false);
    expect(canCreateUserWithRole("system_admin", "company_admin")).toBe(true);
    expect(canCreateUserWithRole("system_admin", "candidate")).toBe(true);

    expect(canCreateUserWithRole("company_admin", "candidate")).toBe(true);
    expect(canCreateUserWithRole("company_admin", "company_admin")).toBe(false);
    expect(canCreateUserWithRole("company_admin", "system_admin")).toBe(false);
  });
});
