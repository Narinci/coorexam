"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Download, FileJson, Upload, UserPlus, Users } from "lucide-react";
import { CANDIDATE_IMPORT_TEMPLATE, parseCandidatesJson } from "@coreexam/shared";
import { Badge, Button, DataTable, Field, Input, Modal, Panel } from "@coreexam/ui";
import { downloadJson } from "@/lib/download";

interface CandidateItem {
  id: string;
  companySlug: string;
  fullName: string;
  email: string;
  accessCode: string;
}

const INITIAL_CANDIDATES: CandidateItem[] = [
  { id: "c1", companySlug: "narinci-academy", fullName: "Tural Hasanov", email: "tural@narinci.io", accessCode: "K7M4-P9Q2" },
  { id: "c2", companySlug: "narinci-academy", fullName: "Aysel Mammadova", email: "aysel@narinci.io", accessCode: "R3W8-V5N6" },
  { id: "c3", companySlug: "caspian-tech", fullName: "Nigar Aliyeva", email: "nigar@caspian.tech", accessCode: "H2X9-T4B7" },
];

const CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function generateRandomPassword(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
    if (i === 3) out += "-";
  }
  return out;
}

export function CompanyCandidatesPanel({
  companySlug,
  companyName,
}: {
  companySlug: string;
  companyName: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [candidates, setCandidates] = useState<CandidateItem[]>(INITIAL_CANDIDATES);
  const [open, setOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [bulkCount, setBulkCount] = useState(30);
  const [bulkPrefix, setBulkPrefix] = useState("candidate");
  const [bulkDomain, setBulkDomain] = useState(`${companySlug}.com`);
  const [notice, setNotice] = useState<string | null>(null);

  const scoped = candidates.filter((c) => c.companySlug === companySlug);

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    setCandidates((prev) => [
      {
        id: crypto.randomUUID(),
        companySlug,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        accessCode: generateRandomPassword(),
      },
      ...prev,
    ]);
    setFullName("");
    setEmail("");
    setOpen(false);
  }

  function handleBulkGenerate(event: FormEvent) {
    event.preventDefault();
    const count = Math.min(500, Math.max(1, bulkCount));
    const startIndex = scoped.length + 1;
    const generated: CandidateItem[] = Array.from({ length: count }, (_, i) => {
      const num = String(startIndex + i).padStart(3, "0");
      return {
        id: crypto.randomUUID(),
        companySlug,
        fullName: `${bulkPrefix} ${num}`,
        email: `${bulkPrefix.toLowerCase().replace(/[^a-z0-9]+/g, "")}${num}@${bulkDomain.trim()}`,
        accessCode: generateRandomPassword(),
      };
    });
    setCandidates((prev) => [...generated, ...prev]);
    setNotice(`Generated ${count} candidates with random passwords.`);
    setBulkOpen(false);
  }

  async function handleImportJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const parsed = parseCandidatesJson(await file.text());
    event.target.value = "";
    if (!parsed.ok) {
      setNotice(parsed.error);
      return;
    }
    const imported: CandidateItem[] = parsed.items.map((item) => ({
      id: crypto.randomUUID(),
      companySlug,
      fullName: item.fullName,
      email: item.email,
      accessCode: generateRandomPassword(),
    }));
    setCandidates((prev) => [...imported, ...prev]);
    setNotice(`Imported ${imported.length} candidates.`);
  }

  return (
    <Panel className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">Candidates</h2>
          <Badge tone="neutral">{scoped.length}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImportJson} />
          <Button variant="secondary" size="sm" onClick={() => downloadJson("coorexam-candidates-template.json", CANDIDATE_IMPORT_TEMPLATE)}>
            <FileJson className="h-3.5 w-3.5" />
            JSON template
          </Button>
          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={scoped.length === 0}
            onClick={() =>
              downloadJson(
                `${companySlug}-candidates.json`,
                scoped.map(({ fullName: n, email: e, accessCode: p }) => ({ fullName: n, email: e, password: p })),
              )
            }
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </Button>
          <Button variant="dark" size="sm" onClick={() => setBulkOpen(true)}>
            <Users className="h-3.5 w-3.5" />
            Auto-generate
          </Button>
          <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
            <UserPlus className="h-3.5 w-3.5" />
            Add
          </Button>
        </div>
      </div>

      {notice ? (
        <div className="rounded-2xl border border-border bg-surface-subtle px-4 py-2.5 text-xs font-bold text-ink">
          {notice}
        </div>
      ) : null}

      <DataTable
        headers={["Full name", "Email", "Password / Access code"]}
        empty={`No candidates in ${companyName}.`}
        rows={scoped.map((c) => [
          c.fullName,
          <span key={`${c.id}-e`} className="font-mono text-xs text-ink-muted">{c.email}</span>,
          <span key={`${c.id}-c`} className="rounded-full bg-canvas px-3 py-1 font-mono text-xs font-bold text-ink">
            {c.accessCode}
          </span>,
        ])}
      />

      <Modal open={open} title={`Add candidate to ${companyName}`} onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Full name">
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Candidate full name" />
          </Field>
          <Field label="Email">
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="candidate@company.com" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={bulkOpen} title={`Auto-generate candidates (${companyName})`} onClose={() => setBulkOpen(false)}>
        <form onSubmit={handleBulkGenerate} className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[10, 30, 40, 50, 100].map((preset) => (
              <Button
                key={preset}
                size="sm"
                variant={bulkCount === preset ? "dark" : "secondary"}
                onClick={() => setBulkCount(preset)}
              >
                {preset} people
              </Button>
            ))}
          </div>
          <Field label="Number of candidates (1 - 500)">
            <Input type="number" min={1} max={500} value={bulkCount} onChange={(e) => setBulkCount(Number(e.target.value))} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Name prefix">
              <Input required value={bulkPrefix} onChange={(e) => setBulkPrefix(e.target.value)} />
            </Field>
            <Field label="Email domain">
              <Input required value={bulkDomain} onChange={(e) => setBulkDomain(e.target.value)} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBulkOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Generate {bulkCount} with random passwords</Button>
          </div>
        </form>
      </Modal>
    </Panel>
  );
}
