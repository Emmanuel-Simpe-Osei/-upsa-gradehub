import BackButton from "@/components/BackButton";

export default function SettingsPage() {
  return (
    <main className="min-h-screen bg-[#f4f4f4] pb-28">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="flex items-center justify-between gap-4">
          <BackButton label="Back" />
          <h1 className="text-3xl font-extrabold text-[#00004e]">Settings</h1>
        </div>

        <div className="mt-8 rounded-3xl bg-white p-6 shadow-sm">
          <p className="text-gray-600">
            Next: add grading system settings + export options.
          </p>
        </div>
      </div>
    </main>
  );
}
