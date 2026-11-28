"use client";

import { motion } from "framer-motion";
import React from "react";

interface SplitTextProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "span";
  splitBy?: "chars" | "words";
  className?: string;
  delay?: number;
  stagger?: number;
}

export function SplitText({
  text,
  as: Tag = "h1",
  splitBy = "chars",
  className = "",
  delay = 0.05,
  stagger = 0.028,
}: SplitTextProps) {
  const words = text.split(" ");
  let unitCounter = 0;

  return (
    <Tag aria-label={text} className={className}>
      <span aria-hidden="true" className="inline">
        {words.map((word, wordIdx) => {
          if (splitBy === "words") {
            const currentIndex = unitCounter++;
            return (
              <span
                key={`${word}-${wordIdx}`}
                className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0 pb-[0.04em]"
              >
                <motion.span
                  className="inline-block will-change-transform"
                  initial={{ y: "108%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{
                    duration: 0.72,
                    delay: delay + currentIndex * 0.065,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {word}
                </motion.span>
              </span>
            );
          }

          return (
            <span
              key={`${word}-${wordIdx}`}
              className="inline-block whitespace-nowrap mr-[0.26em] last:mr-0"
            >
              {Array.from(word).map((char, charIdx) => {
                const currentIndex = unitCounter++;
                return (
                  <span
                    key={`${char}-${charIdx}`}
                    className="inline-block overflow-hidden align-bottom pb-[0.04em]"
                  >
                    <motion.span
                      className="inline-block will-change-transform"
                      initial={{ y: "108%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      transition={{
                        duration: 0.72,
                        delay: delay + currentIndex * stagger,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      {char}
                    </motion.span>
                  </span>
                );
              })}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}

export default SplitText;
