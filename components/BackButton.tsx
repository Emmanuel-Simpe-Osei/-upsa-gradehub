// BackButton.tsx
"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

export default function BackButton({ label = "Back" }: { label?: string }) {
  const router = useRouter();

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => router.back()}
      className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#00004e] shadow-md border-2 border-gray-200 hover:border-[#ffb606] hover:shadow-lg transition-all"
      aria-label="Go back"
    >
      <span className="text-lg leading-none font-bold">←</span>
      <span>{label}</span>
    </motion.button>
  );
}
