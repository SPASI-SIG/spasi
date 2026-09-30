"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface WordFadeInProps {
  words: string;
  className?: string;
  delay?: number;
  viewportMargin?: string;
}

export function WordFadeIn({
  words,
  className,
  delay = 0.04,
  viewportMargin = "0px 0px -150px 0px",
}: WordFadeInProps) {
  const _words = words.split(" ");

  return (
    <motion.span
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: viewportMargin }}
      className={cn("inline-block", className)}
    >
      {_words.map((word, i) => (
        <motion.span
          key={`${word}-${i}`}
          variants={{
            hidden: { opacity: 0, y: 14, filter: "blur(6px)" },
            visible: {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              transition: {
                duration: 0.5,
                delay: i * delay,
                ease: [0.16, 1, 0.3, 1],
              },
            },
          }}
          className="inline-block mr-[0.25em] last:mr-0"
        >
          {word}
        </motion.span>
      ))}
    </motion.span>
  );
}
