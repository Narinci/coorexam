"use client";

import { useState, type FormEvent } from "react";
import { UserPlus } from "lucide-react";
import { Badge, Button, DataTable, Field, Input, Modal, Panel } from "@coreexam/ui";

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

function previewAccessCode(): string {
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
  const [candidates, setCandidates] = useState<CandidateItem[]>(INITIAL_CANDIDATES);
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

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
        accessCode: previewAccessCode(),
      },
      ...prev,
    ]);
    setFullName("");
    setEmail("");
    setOpen(false);
  }

  return (
    <Panel className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">Candidates</h2>
          <Badge tone="neutral">{scoped.length}</Badge>
        </div>
        <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Add candidate
        </Button>
      </div>

      <DataTable
        headers={["Full name", "Email", "One-time access code"]}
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
            <Button type="submit" variant="primary">Create candidate</Button>
          </div>
        </form>
      </Modal>
    </Panel>
  );
}
