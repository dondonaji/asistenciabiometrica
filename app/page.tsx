"use client";

import { BiometricScanner } from "@/components/BiometricScanner";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-gray-900 to-black">
      <div className="w-full max-w-md px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-1">
            Asistencia
          </h1>
          <p className="text-gray-400 text-sm">
            Sistema de Registro
          </p>
        </div>

        {/* Scanner Card */}
        <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700">
          <BiometricScanner />
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            Versión 1.1
          </p>
        </div>
      </div>
    </main>
  );
}
