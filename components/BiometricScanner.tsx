"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Fingerprint, CheckCircle, XCircle, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { registerAttendance, AttendanceResult } from "@/lib/attendance";
import { toast } from "sonner";

interface BiometricScannerProps {
    onScanComplete?: (result: AttendanceResult) => void;
}

export const BiometricScanner: React.FC<BiometricScannerProps> = ({
    onScanComplete,
}) => {
    const [status, setStatus] = useState<"idle" | "scanning" | "success" | "error">(
        "idle"
    );
    const [progress, setProgress] = useState(0);
    const [result, setResult] = useState<AttendanceResult | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const startTimeRef = useRef<number>(0);

    // SCAN_DURATION_MS: Time user must hold to complete scan
    const SCAN_DURATION_MS = 1500;

    // Reset state helper
    const resetScanner = () => {
        setStatus("idle");
        setProgress(0);
        setResult(null);
    };

    const startScan = () => {
        if (status === "success" || status === "scanning") return;

        // Haptics if available
        if (navigator.vibrate) navigator.vibrate(50);

        setStatus("scanning");
        startTimeRef.current = Date.now();
        setProgress(0);

        // Get location immediately in background
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition(
                () => { }, // Success, just warming up
                (err) => console.warn("Location warmup error", err),
                { enableHighAccuracy: true, maximumAge: 10000 }
            );
        }

        // Animation loop logic is handled by requestAnimationFrame in a real app, 
        // but here we used `setInterval` for simplicity in the "hold" logic.
        // However, for smooth progress bar, we'll try a raf loop or just CSS transition.
        // Let's use a dense interval for the hold logic.

        const tickRate = 16; // ~60fps
        timerRef.current = setInterval(() => {
            const elapsed = Date.now() - startTimeRef.current;
            const newProgress = Math.min((elapsed / SCAN_DURATION_MS) * 100, 100);

            setProgress(newProgress);

            if (elapsed >= SCAN_DURATION_MS) {
                completeScan();
            }
        }, tickRate);
    };

    const cancelScan = () => {
        if (status === "scanning") {
            if (timerRef.current) clearInterval(timerRef.current);
            setStatus("idle");
            setProgress(0);
        }
    };

    const completeScan = async () => {
        if (timerRef.current) clearInterval(timerRef.current);

        // Haptics confirm
        if (navigator.vibrate) navigator.vibrate([50, 50, 50]);

        // Show processing state (stay at 100% or pulse)
        // Actually, distinct state? Let's verify immediately.

        try {
            // Get Location
            let lat, lng;
            if ("geolocation" in navigator) {
                try {
                    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
                        navigator.geolocation.getCurrentPosition(resolve, reject, {
                            enableHighAccuracy: true,
                            timeout: 5000
                        });
                    });
                    lat = pos.coords.latitude;
                    lng = pos.coords.longitude;
                } catch (e) {
                    console.error("Location failed", e);
                    toast.error("No se pudo obtener ubicación. Intente de nuevo.");
                    // Should we fail attendance? For MVP yes, location is key.
                    // But let's allow it for now with a warning? 
                    // Requirement: "devuelve ... ubicación". Let's assume location is processed.
                }
            }

            const data = await registerAttendance(lat, lng);
            setResult(data);

            if (data.success) {
                setStatus("success");
                if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
                toast.success(data.message);
            } else {
                setStatus("error");
                if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
                toast.error(data.message);
                setTimeout(resetScanner, 3000); // Auto reset error
            }

            if (onScanComplete) onScanComplete(data);

        } catch (error) {
            setStatus("error");
            toast.error("Error de conexión");
        }
    };

    return (
        <div className="flex flex-col items-center justify-center p-6 w-full max-w-sm mx-auto">
            {/* Scanner Area */}
            <div
                className="relative flex items-center justify-center w-64 h-64 mb-8 select-none outline-none"
                onPointerDown={startScan}
                onPointerUp={cancelScan}
                onPointerLeave={cancelScan}
                onContextMenu={(e) => e.preventDefault()}
                style={{ touchAction: "none" }} // Prevent scroll while holding
            >
                {/* Background Ring */}
                <div className={cn(
                    "absolute inset-0 rounded-full border-4 border-white/5 transition-all duration-500",
                    status === "scanning" && "scale-105 border-primary/20"
                )} />

                {/* Progress Ring (SVG) */}
                <svg className="absolute inset-0 w-full h-full transform -rotate-90 pointer-events-none">
                    <motion.circle
                        cx="128"
                        cy="128"
                        r="120"
                        stroke="currentColor"
                        strokeWidth="8"
                        fill="transparent"
                        className={cn(
                            "text-primary",
                            status === "success" && "text-green-500",
                            status === "error" && "text-red-500"
                        )}
                        strokeDasharray={2 * Math.PI * 120}
                        strokeDashoffset={2 * Math.PI * 120 * (1 - progress / 100)}
                        initial={{ strokeDashoffset: 2 * Math.PI * 120 }}
                        animate={{
                            strokeDashoffset: 2 * Math.PI * 120 * (1 - progress / 100),
                            stroke: status === "success" ? "#22c55e" : (status === "error" ? "#ef4444" : "var(--primary)")
                        }}
                        transition={{ duration: 0.1, ease: "linear" }} // Smooth updates
                    />
                </svg>

                {/* Pulsing Glow behind Icon */}
                <div className={cn(
                    "absolute inset-0 rounded-full bg-primary/10 blur-3xl opacity-0 transition-opacity duration-500",
                    (status === "idle" || status === "scanning") && "opacity-50 animate-pulse",
                    status === "success" && "bg-green-500/20 opacity-100",
                    status === "error" && "bg-red-500/20 opacity-100"
                )} />

                {/* Dynamic Icon */}
                <div className="relative z-10 p-8 rounded-full bg-black/20 backdrop-blur-sm border border-white/10 shadow-2xl">
                    <AnimatePresence mode="wait">
                        {status === "success" ? (
                            <motion.div
                                key="success"
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1.2, opacity: 1 }}
                                className="text-green-500"
                            >
                                <CheckCircle size={80} />
                            </motion.div>
                        ) : status === "error" ? (
                            <motion.div
                                key="error"
                                initial={{ rotate: -45, scale: 0.8 }}
                                animate={{ rotate: 0, scale: 1.2 }}
                                className="text-red-500"
                            >
                                <XCircle size={80} />
                            </motion.div>
                        ) : (
                            <motion.div
                                key="fingerprint"
                                animate={{
                                    scale: status === "scanning" ? 1.1 : 1,
                                    opacity: status === "scanning" ? 1 : 0.7
                                }}
                                className={cn(
                                    "text-primary transition-colors",
                                    status === "scanning" && "text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]"
                                )}
                            >
                                <Fingerprint size={80} strokeWidth={1} />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Instructions / Status Text */}
            <div className="text-center space-y-2 h-24">
                <h2 className="text-2xl font-bold tracking-tight text-white">
                    {status === "idle" && "Toque para checar"}
                    {status === "scanning" && "Escaneando..."}
                    {status === "success" && "¡Listo!"}
                    {status === "error" && "Error"}
                </h2>
                <p className="text-muted-foreground text-sm font-medium">
                    {status === "idle" && "Mantenga presionado el sensor"}
                    {status === "scanning" && "No suelte el botón"}
                    {status === "success" && result?.timestamp && (
                        <span className="flex items-center justify-center gap-2">
                            {new Date(result.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            {result.location && <MapPin className="w-3 h-3 text-primary" />}
                        </span>
                    )}
                    {status === "error" && "Intente nuevamente"}
                </p>
            </div>

            {/* Reset Button (Only visible on final states) */}
            {(status === "success" || status === "error") && (
                <motion.button
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={resetScanner}
                    className="mt-6 px-8 py-3 bg-secondary hover:bg-secondary/80 text-secondary-foreground rounded-full text-sm font-semibold transition-colors"
                >
                    Nueva Asistencia
                </motion.button>
            )}
        </div>
    );
};
