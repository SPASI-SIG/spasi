"use client";

import Link from "next/link";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, FileText, ShieldCheck, Users, X } from "lucide-react";

export interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200" />
        <Dialog.Content
          aria-labelledby="about-title"
          className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-full max-w-md origin-center rounded-2xl bg-white/95 p-6 backdrop-blur-md border border-slate-200/90 shadow-floating focus:outline-none animate-in fade-in zoom-in-[0.98] duration-200 max-h-[90vh] overflow-y-auto scrollbar-none space-y-5"
        >
          <div className="flex items-center justify-between pb-4 border-b border-slate-200/80">
            <div className="flex items-center gap-2.5">
              <Image
                src="/images/spasi-logo.webp"
                alt="SPASI Logo"
                width={28}
                height={28}
                className="h-7 w-auto object-contain"
              />
              <div>
                <Dialog.Title id="about-title" className="text-[18px] font-semibold text-slate-900 leading-none">
                  Tentang SPASI
                </Dialog.Title>
                <Dialog.Description className="text-[12px] text-slate-500 mt-1">
                  Versi 0.1.0-alpha · WebGIS SDSS
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Tutup tentang SPASI"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <X className="h-4 w-4" strokeWidth={1.25} />
              </button>
            </Dialog.Close>
          </div>

          <div className="space-y-2 text-[13px] text-slate-600 leading-relaxed">
            <p>
              <strong className="font-semibold text-slate-900">SPASI</strong> (Sistem Pendukung Analisis Spasial Investasi)
              adalah platform WebGIS berbasis Spatial Decision Support System (SDSS) yang memadukan data
              geospasial real-time OpenStreetMap dan AI untuk mengevaluasi kelayakan lokasi bisnis secara objektif,
              terukur, dan bebas bias intuisi.
            </p>
          </div>

          <div className="h-px bg-slate-200/80 w-full" aria-hidden="true" />

          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" strokeWidth={1.25} />
              <h3 className="text-[14px] font-semibold text-slate-900 leading-none">
                Tim Pengembang
              </h3>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 divide-y divide-slate-200/70 overflow-hidden text-[13px]">
              <div className="p-3">
                <p className="font-semibold text-slate-900">Habibi Farhan Hamdani</p>
                <p className="text-slate-600">Project Manager</p>
              </div>
              <div className="p-3">
                <p className="font-semibold text-slate-900">Daffa Bisma Rudidharma</p>
                <p className="text-slate-600">Frontend Developer</p>
              </div>
              <div className="p-3">
                <p className="font-semibold text-slate-900">Muhammad Abi Rizky</p>
                <p className="text-slate-600">Frontend Developer</p>
              </div>
              <div className="p-3">
                <p className="font-semibold text-slate-900">Muhammad Daffa Singawinata</p>
                <p className="text-slate-600">Backend Developer</p>
              </div>
              <div className="p-3">
                <p className="font-semibold text-slate-900">Yonanda Yuliana</p>
                <p className="text-slate-600">System Analyst</p>
              </div>
            </div>
          </div>

          <div className="h-px bg-slate-200/80 w-full" aria-hidden="true" />

          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-600" strokeWidth={1.25} />
              <h3 className="text-[14px] font-semibold text-slate-900 leading-none">
                Ketentuan & Lisensi
              </h3>
            </div>
            <p className="text-[12px] text-slate-600 leading-normal">
              Penyedia data peta: © OpenStreetMap contributors & CARTO. Penggunaan platform tunduk pada syarat dan ketentuan yang berlaku.
            </p>

            <Link
              href="/terms"
              onClick={onClose}
              className="group mt-2 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/60 p-3 text-[13px] font-semibold text-blue-700 hover:bg-blue-100/70 hover:text-blue-900 active:scale-[0.97] transition-[color,background-color,border-color,transform] duration-150"
            >
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-600" strokeWidth={1.25} />
                <span>Buka Ketentuan Layanan (Terms of Service)</span>
              </div>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.25} />
            </Link>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
