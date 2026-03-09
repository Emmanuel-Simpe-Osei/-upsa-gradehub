"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";

// Animation variants
const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
};

const staggerChildren = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Decorative background pattern */}
      <div className="absolute inset-0 opacity-5 pointer-events-none">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(circle at 2px 2px, #00004e 1px, transparent 0)",
            backgroundSize: "40px 40px",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        {/* Hero section */}
        <motion.section
          initial="initial"
          animate="animate"
          variants={staggerChildren}
          className="grid items-center gap-12 lg:grid-cols-2"
        >
          {/* Left: Text + Buttons */}
          <motion.div variants={fadeInUp}>
            {/* University badge */}
            <div className="inline-flex items-center gap-2 bg-[#00004e]/5 px-4 py-2 rounded-full border border-[#00004e]/10 mb-6">
              <span className="w-2 h-2 bg-[#ffb606] rounded-full" />
              <span className="text-xs font-bold text-[#00004e]">
                UNIVERSITY OF PROFESSIONAL STUDIES, ACCRA
              </span>
            </div>

            <h1 className="text-5xl font-light leading-tight text-[#00004e] sm:text-6xl lg:text-7xl">
              UPSA <span className="font-bold text-[#ffb606]">GradeHub</span>
            </h1>

            <h2 className="mt-6 text-2xl font-light text-gray-700 sm:text-3xl">
              Track your GPA the{" "}
              <span className="font-bold text-[#00004e]">UPSA way</span>
            </h2>

            <p className="mt-6 max-w-xl text-base text-gray-600 leading-relaxed">
              Stay on top of your grades, plan your next semester, and know your
              class standing—without guessing. Your academic success starts
              here.
            </p>

            {/* Stats preview */}
            <div className="mt-8 grid grid-cols-3 gap-4 max-w-md">
              <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
                <p className="text-2xl font-bold text-[#00004e]">4.0</p>
                <p className="text-xs font-medium text-gray-600">Scale</p>
              </div>
              <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
                <p className="text-2xl font-bold text-[#00004e]">6</p>
                <p className="text-xs font-medium text-gray-600">Classes</p>
              </div>
              <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
                <p className="text-2xl font-bold text-[#00004e]">100%</p>
                <p className="text-xs font-medium text-gray-600">Free</p>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/dashboard"
                className="group relative inline-flex items-center justify-center overflow-hidden rounded-xl bg-[#00004e] px-8 py-4 font-bold text-white transition-all hover:bg-[#00004e]/90 shadow-xl hover:shadow-2xl"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Get Started
                  <span className="text-lg group-hover:translate-x-1 transition-transform">
                    →
                  </span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-[#ffb606]/0 via-[#ffb606]/20 to-[#ffb606]/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              </Link>

              <Link
                href="#features"
                className="inline-flex items-center justify-center rounded-xl border-2 border-gray-200 bg-white px-8 py-4 font-bold text-[#00004e] transition-all hover:border-[#ffb606] hover:shadow-lg hover:-translate-y-0.5"
              >
                See Features
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="mt-8 flex items-center gap-4 text-sm text-gray-500">
              <div className="flex items-center gap-1">
                <span className="text-[#ffb606]">✓</span>
                <span className="font-medium">No signup</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[#ffb606]">✓</span>
                <span className="font-medium">Free forever</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[#ffb606]">✓</span>
                <span className="font-medium">UPSA formula</span>
              </div>
            </div>
          </motion.div>

          {/* Right: Hero image with floating elements */}
          <motion.div variants={fadeInUp} className="relative">
            {/* Main image card */}
            <div className="relative rounded-3xl bg-white p-3 shadow-2xl border border-gray-100">
              <div className="absolute -top-3 -right-3 w-20 h-20 bg-[#ffb606] rounded-2xl rotate-12 -z-10" />
              <div className="absolute -bottom-3 -left-3 w-32 h-32 bg-[#00004e]/5 rounded-3xl -z-10" />

              <Image
                src="/hero.png"
                alt="UPSA GradeHub dashboard preview"
                width={1200}
                height={800}
                className="h-auto w-full rounded-2xl border border-gray-100"
                priority
              />

              {/* Floating stats cards */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                className="absolute -bottom-6 -left-6 bg-white rounded-xl shadow-xl p-3 border-2 border-gray-100 hidden sm:block"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <span className="text-green-600 font-bold">📊</span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500">
                      Current CGPA
                    </p>
                    <p className="text-lg font-bold text-[#00004e]">3.45</p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="absolute -top-6 -right-6 bg-white rounded-xl shadow-xl p-3 border-2 border-gray-100 hidden sm:block"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-blue-600 font-bold">🎯</span>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-gray-500">Target</p>
                    <p className="text-lg font-bold text-[#ffb606]">
                      First Class
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Bottom decoration */}
            <div className="mt-4 flex justify-center gap-2">
              <div className="w-2 h-2 bg-[#00004e]/20 rounded-full" />
              <div className="w-2 h-2 bg-[#00004e]/40 rounded-full" />
              <div className="w-2 h-2 bg-[#ffb606] rounded-full" />
              <div className="w-2 h-2 bg-[#00004e]/40 rounded-full" />
              <div className="w-2 h-2 bg-[#00004e]/20 rounded-full" />
            </div>
          </motion.div>
        </motion.section>

        {/* Features section */}
        <motion.section
          id="features"
          initial="initial"
          whileInView="animate"
          viewport={{ once: true }}
          variants={staggerChildren}
          className="mt-32"
        >
          <motion.div variants={fadeInUp} className="text-center mb-16">
            <span className="text-sm font-bold text-[#ffb606] tracking-wider">
              WHY CHOOSE GRADEHUB
            </span>
            <h3 className="text-3xl font-light text-[#00004e] mt-2 sm:text-4xl">
              Everything you need to <span className="font-bold">succeed</span>
            </h3>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: "📊",
                title: "GPA Calculator",
                description:
                  "Calculate your semester GPA and CGPA instantly using the official UPSA grading scale.",
                color: "from-blue-500 to-blue-600",
              },
              {
                icon: "🎯",
                title: "Goal Planner",
                description:
                  "Set target classes and see exactly what grades you need to achieve them.",
                color: "from-green-500 to-green-600",
              },
              {
                icon: "📈",
                title: "Progress Tracking",
                description:
                  "Visualize your academic performance over time with beautiful charts.",
                color: "from-purple-500 to-purple-600",
              },
              {
                icon: "🔄",
                title: "What-If Scenarios",
                description:
                  "Experiment with different grades to see how they affect your CGPA.",
                color: "from-orange-500 to-orange-600",
              },
              {
                icon: "📚",
                title: "Semester Planning",
                description:
                  "Plan your current semester courses and get grade recommendations.",
                color: "from-red-500 to-red-600",
              },
              {
                icon: "📄",
                title: "PDF Reports",
                description:
                  "Generate professional academic reports to track your progress.",
                color: "from-indigo-500 to-indigo-600",
              },
            ].map((feature, index) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                whileHover={{ y: -5, transition: { duration: 0.2 } }}
                className="group relative bg-white rounded-2xl p-6 shadow-lg border border-gray-100 hover:shadow-2xl transition-all"
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-5 rounded-2xl transition-opacity`}
                />
                <div className="relative">
                  <div className="text-4xl mb-4">{feature.icon}</div>
                  <h4 className="text-lg font-bold text-[#00004e] mb-2">
                    {feature.title}
                  </h4>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* CTA Section */}
        <motion.section
          initial="initial"
          whileInView="animate"
          viewport={{ once: true }}
          variants={fadeInUp}
          className="mt-32 relative"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#00004e] to-[#1a1a8d] rounded-3xl -z-10" />
          <div className="relative bg-gradient-to-br from-[#00004e] to-[#1a1a8d] rounded-3xl p-12 text-center overflow-hidden">
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-32 translate-x-32" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#ffb606]/10 rounded-full translate-y-24 -translate-x-24" />

            <motion.div
              initial={{ scale: 0.95 }}
              whileInView={{ scale: 1 }}
              transition={{ duration: 0.5 }}
              className="relative"
            >
              <span className="text-6xl mb-4 block">🎓</span>
              <h3 className="text-3xl font-light text-white sm:text-4xl">
                Ready to take control of your{" "}
                <span className="font-bold text-[#ffb606]">grades</span>?
              </h3>
              <p className="mt-4 text-white/80 max-w-2xl mx-auto text-lg">
                Join hundreds of UPSA students already using GradeHub to plan
                their academic success.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center mt-8 bg-[#ffb606] text-[#00004e] px-8 py-4 rounded-xl font-bold text-lg hover:bg-[#ffb606]/90 transition-all shadow-xl hover:shadow-2xl hover:-translate-y-0.5"
              >
                Get Started Now
                <span className="ml-2">→</span>
              </Link>
              <p className="mt-4 text-sm text-white/60 font-medium">
                No registration required • 100% free
              </p>
            </motion.div>
          </div>
        </motion.section>

        {/* Footer */}
        <footer className="mt-16 text-center text-sm text-gray-500">
          <p>
            © {new Date().getFullYear()} UPSA GradeHub. Made for UPSA students.
          </p>
        </footer>
      </div>
    </main>
  );
}
