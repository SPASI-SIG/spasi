"use client";

import { motion, AnimatePresence } from "framer-motion";
import { WordFadeIn } from "@/components/magicui/WordFadeIn";
import { BlurFade } from "@/components/magicui/BlurFade";

interface AuthCardHeaderProps {
  subtitle: string;
}

export function AuthCardHeader({ subtitle }: AuthCardHeaderProps) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight">
        <WordFadeIn words="Selamat Datang di SPASI" viewportMargin="0px" delay={0.04} />
      </h1>

      <div className="mt-2.5 min-h-[48px] sm:min-h-[40px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={subtitle}
            initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -4, filter: "blur(4px)" }}
            transition={{
              duration: 0.3,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <p className="font-sans text-sm sm:text-base text-slate-600 leading-relaxed">
              {subtitle}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
