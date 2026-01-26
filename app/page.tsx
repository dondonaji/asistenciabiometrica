"use client";

import { BiometricScanner } from "@/components/BiometricScanner";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-secondary/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="z-10 w-full max-w-md px-4">
        {/* Header */}
        <div className="text-center mb-12 space-y-2">
          <h1 className="text-3xl font-bold tracking-tighter text-white">
            Asistencia
          </h1>
          <p className="text-white/50 text-sm">
            Sistema de Seguridad Biométrica
          </p>
        </div>

        {/* Card Container */}
        <div className="glass-card rounded-3xl p-8 border border-white/10 relative overflow-hidden">
          {/* Inner Glow */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

          <BiometricScanner />

          <div className="mt-8 pt-6 border-t border-white/5 text-center">
            <p className="text-xs text-white/30 font-mono">
              ID: {Math.random().toString(36).substring(7).toUpperCase()} • V 1.0
            </p>
          </div>
        </div>
      </div>

      {/* Footer / Branding */}
      <footer className="absolute bottom-6 text-center w-full">
        <p className="text-[10px] text-white/20 uppercase tracking-widest font-semibold">
          Secure Access MVP
        </p>
      </footer>
    </main>
  );
}
