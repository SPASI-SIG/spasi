"use client";

import Link from "next/link";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, FileText, ShieldCheck, Users, X } from "lucide-react";

export interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TEAM_MEMBERS = [
  { name: "Habibi Farhan Hamdani", role: "Project Manager", initials: "HF", lead: true },
  { name: "Daffa Bisma Rudidharma", role: "Frontend Developer", initials: "DB", lead: false },
  { name: "Muhammad Abi Rizky", role: "Frontend Developer", initials: "MA", lead: false },
  { name: "Muhammad Daffa Singawinata", role: "Backend Developer", initials: "MD", lead: false },
  { name: "Yonanda Yuliana", role: "System Analyst", initials: "YY", lead: false },
];

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm animate-in fade-in duration-200" />
        <Dialog.Content
          aria-labelledby="about-title"
          className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-32px)] max-w-[540px] origin-center rounded-3xl bg-white p-7 border border-slate-200/80 shadow-2xl focus:outline-none animate-in fade-in zoom-in-[0.98] duration-200 max-h-[90vh] overflow-y-auto scroll-thin space-y-7"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-11 items-center rounded-xl bg-slate-50 px-3 shrink-0">
                <Image
                  src="/images/spasi-logo.webp"
                  alt="SPASI Logo"
                  width={120}
                  height={52}
                  className="h-6 w-auto object-contain mix-blend-multiply"
                />
              </div>
              <div>
                <Dialog.Title
                  id="about-title"
                  className="font-display text-[20px] font-bold text-slate-900 leading-tight"
                >
                  Tentang SPASI
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-[13px] text-slate-500">
                  v0.1.0-alpha · WebGIS SDSS
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Tutup tentang SPASI"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <p className="text-[14.5px] text-slate-700 leading-[1.65]">
            <strong className="font-semibold text-slate-900">SPASI</strong> (Sistem Pendukung
            Analisis Spasial Investasi) adalah platform WebGIS berbasis{" "}
            <span className="font-medium text-slate-900">Spatial Decision Support System (SDSS)</span>{" "}
            yang memadukan data geospasial real-time OpenStreetMap dan AI untuk mengevaluasi
            kelayakan lokasi bisnis secara objektif dan terukur.
          </p>

          <section className="space-y-3.5" aria-label="Tim Pengembang">
            <div className="flex items-center gap-2">
              <Users className="h-[18px] w-[18px] text-accent" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="font-display text-[16px] font-semibold text-slate-900 leading-snug">
                Tim Pengembang
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {TEAM_MEMBERS.map((member) => (
                <div
                  key={member.name}
                  className={
                    member.lead
                      ? "sm:col-span-2 flex items-center gap-3.5 rounded-xl bg-slate-50/90 px-4 py-3"
                      : "flex items-center gap-3 rounded-xl bg-slate-50/90 px-4 py-3"
                  }
                >
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft font-display text-[12px] font-bold text-accent"
                  >
                    {member.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-slate-900 leading-snug">
                      {member.name}
                    </p>
                    <p className="text-[13px] text-slate-500 leading-snug">
                      {member.role}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3.5" aria-label="Ketentuan dan Lisensi">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-[18px] w-[18px] text-accent" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="font-display text-[16px] font-semibold text-slate-900 leading-snug">
                Ketentuan &amp; Lisensi
              </h3>
            </div>
            <p className="text-[13px] text-slate-600 leading-[1.6]">
              Penyedia data peta: © OpenStreetMap contributors &amp; CARTO. Penggunaan platform
              tunduk pada syarat dan ketentuan yang berlaku.
            </p>

            <Link
              href="/terms"
              onClick={onClose}
              className="group flex items-center justify-between rounded-xl bg-accent-soft px-4 py-3 text-[14px] font-semibold text-accent hover:bg-accent hover:text-white active:scale-[0.98] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1"
            >
              <span className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Buka Ketentuan Layanan</span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Link>
          </section>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
