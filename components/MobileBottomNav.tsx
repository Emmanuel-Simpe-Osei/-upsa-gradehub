// MobileBottomNav.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const tabs = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/dashboard/gpa-planner", label: "Planner", icon: "🎯" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <>
      {/* Spacer to prevent content from hiding behind nav */}
      <div className="md:hidden h-20 w-full" />

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t-2 border-gray-200 shadow-2xl pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-7xl px-4 py-2">
          <div className="grid grid-cols-3 gap-2">
            {tabs.map((tab) => {
              const active = isActive(pathname, tab.href);

              return (
                <Link key={tab.href} href={tab.href} className="relative">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl py-3 px-1 transition-all ${
                      active
                        ? "bg-gradient-to-br from-[#00004e] to-[#1a1a8d] text-white shadow-lg"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {/* Active indicator dot */}
                    {active && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute -top-1 w-1 h-1 rounded-full bg-[#ffb606]"
                        transition={{
                          type: "spring",
                          stiffness: 300,
                          damping: 30,
                        }}
                      />
                    )}

                    <span className="text-2xl leading-none">{tab.icon}</span>
                    <span
                      className={`text-xs font-bold ${
                        active ? "text-white" : "text-gray-700"
                      }`}
                    >
                      {tab.label}
                    </span>

                    {/* Small glow effect for active tab */}
                    {active && (
                      <div className="absolute inset-0 rounded-xl bg-white/10 pointer-events-none" />
                    )}
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Safe area handling for modern phones */}
        <div className="h-[env(safe-area-inset-bottom)] bg-white/95 backdrop-blur-md" />
      </nav>
    </>
  );
}
