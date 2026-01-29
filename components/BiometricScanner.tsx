"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, XCircle, MapPin, MapPinOff, Camera, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { registerAttendance, AttendanceResult } from "@/lib/attendance";
// import { submitAttendance } from "@/actions/attendance"; // Disabled for stability
import { toast } from "sonner";
import Webcam from "react-webcam";

interface BiometricScannerProps {
    onScanComplete?: (result: AttendanceResult) => void;
}

export const BiometricScanner: React.FC<BiometricScannerProps> = ({
    onScanComplete,
}) => {
    const [status, setStatus] = useState<"idle" | "scanning" | "success" | "error" | "cooldown" | "evidence_needed">("idle");
    const [progress, setProgress] = useState(0);
    const [result, setResult] = useState<AttendanceResult | null>(null);
    const [locationPermission, setLocationPermission] = useState<"granted" | "denied" | "prompt" | "checking">("checking");
    const [coords, setCoords] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);

    // Webcam refs
    const webcamRef = useRef<Webcam>(null);
    const [evidencePhoto, setEvidencePhoto] = useState<string | null>(null);

    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const startTimeRef = useRef<number>(0);
    const cooldownTimerRef = useRef<NodeJS.Timeout | null>(null);

    const SCAN_DURATION_MS = 1000; // Faster (was 1500)
    const COOLDOWN_DURATION_MS = 3000; // Faster cooldown
    const HIGH_ACCURACY_THRESHOLD = 300; // More forgiving for demo (was 100)

    // Robust Location Request
    const requestLocation = async (retries = 1): Promise<{ lat: number, lng: number, accuracy: number } | null> => {
        if (!("geolocation" in navigator)) return null;

        const getLocation = (options: PositionOptions): Promise<GeolocationPosition> => {
            return new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, options);
            });
        };

        try {
            // Try high accuracy first
            const pos = await getLocation({ enableHighAccuracy: true, timeout: 5000 });
            return { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
        } catch (e) {
            if (retries > 0) {
                // Retry with low accuracy (faster, more robust)
                try {
                    const pos = await getLocation({ enableHighAccuracy: false, timeout: 5000 });
                    return { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
                } catch {
                    return null;
                }
            }
            return null;
        }
    };

    // Initial check
    useEffect(() => {
        const check = async () => {
            const pos = await requestLocation();
            if (pos) {
                setCoords(pos);
                setLocationPermission("granted");
            } else {
                setLocationPermission("denied"); // Or simple error
            }
        };
        check();
    }, []);

    const resetScanner = () => {
        setStatus("idle");
        setProgress(0);
        setResult(null);
        setEvidencePhoto(null);
        isScanningRef.current = false; // Reset lock
    };

    const lastScanTimeRef = useRef<number>(0);
    const isScanningRef = useRef(false); // Synchronous lock preventing race conditions

    const startScan = async () => {
        // Safety: Clear any existing zombie timers immediately
        if (timerRef.current) clearInterval(timerRef.current);

        // Debounce
        if (Date.now() - lastScanTimeRef.current < 2000) return;

        // Sync Guard (Prevents React State Race Condition)
        if (isScanningRef.current || status !== "idle") return;

        isScanningRef.current = true; // Lock immediately
        if (navigator.vibrate) navigator.vibrate(50);

        // 1. Check Location Freshness
        const freshPos = await requestLocation();
        if (freshPos) {
            setCoords(freshPos);
            setLocationPermission("granted");
        } else {
            setLocationPermission("denied");
        }

        // 2. Decide Strategy
        const locationAccuracy = freshPos?.accuracy || Infinity;
        const needsEvidence = locationAccuracy > HIGH_ACCURACY_THRESHOLD || !freshPos;

        if (needsEvidence) {
            isScanningRef.current = false; // Unlock
            setStatus("evidence_needed");
            return;
        }

        // 3. Normal Flow
        setStatus("scanning");
        startTimeRef.current = Date.now();
        setProgress(0);

        const tickRate = 16;
        timerRef.current = setInterval(() => {
            const elapsed = Date.now() - startTimeRef.current;
            const newProgress = Math.min((elapsed / SCAN_DURATION_MS) * 100, 100);
            setProgress(newProgress);

            if (elapsed >= SCAN_DURATION_MS) {
                // Double safety: Clear interval inside itself before calling complete
                if (timerRef.current) clearInterval(timerRef.current);
                completeScan(freshPos!);
            }
        }, tickRate);
    };

    const captureEvidenceAndSubmit = useCallback(async () => {
        if (!webcamRef.current) return;
        const photo = webcamRef.current.getScreenshot();
        if (photo) {
            setEvidencePhoto(photo);
            await completeScan(coords, photo);
        }
    }, [coords]);

    const completeScan = async (finalCoords: { lat: number, lng: number, accuracy: number } | null, photoSrc?: string) => {
        // Critical: Stop timer
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;

        if (navigator.vibrate) navigator.vibrate([50, 50, 50]);

        try {
            const data = await registerAttendance(
                finalCoords?.lat,
                finalCoords?.lng,
                finalCoords?.accuracy,
                photoSrc
            );

            setResult(data);

            if (data.success) {
                setStatus("success");
                lastScanTimeRef.current = Date.now();
                isScanningRef.current = false; // Unlock only after success/failure logic driven by UI

                if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
                toast.success(data.message);

                cooldownTimerRef.current = setTimeout(resetScanner, COOLDOWN_DURATION_MS);
            } else {
                handleError(data.message);
            }

            if (onScanComplete) onScanComplete(data);

        } catch {
            handleError("Error de conexión con servidor");
        }
    };

    const handleError = (msg: string) => {
        isScanningRef.current = false; // Force Unlock
        setStatus("error");
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        toast.error(msg);
        setTimeout(resetScanner, 3000);
    };

    const cancelScan = () => {
        if (status === "scanning") {
            if (timerRef.current) clearInterval(timerRef.current);
            setStatus("idle");
            setProgress(0);
        }
    };

    // EVIDENCE UI
    if (status === "evidence_needed") {
        return (
            <div className="flex flex-col items-center justify-center p-6 w-full max-w-sm mx-auto space-y-4">
                <div className="bg-yellow-500/10 text-yellow-500 p-3 rounded-lg text-sm flex items-center gap-2">
                    <AlertTriangle size={16} />
                    <span>Ubicación imprecisa. Se requiere foto.</span>
                </div>

                <div className="relative w-64 h-64 rounded-full overflow-hidden border-4 border-yellow-500 bg-black">
                    <Webcam
                        audio={false}
                        ref={webcamRef}
                        screenshotFormat="image/jpeg"
                        className="w-full h-full object-cover transform scale-x-[-1]" // Mirror effect
                        videoConstraints={{ facingMode: "user" }}
                    />
                </div>

                <div className="text-center">
                    <p className="text-white font-medium mb-4">Sonríe para confirmar asistencia</p>
                    <div className="flex gap-4 justify-center">
                        <button
                            onClick={resetScanner}
                            className="text-gray-400 text-sm hover:text-white"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={captureEvidenceAndSubmit}
                            className="bg-yellow-500 text-black px-6 py-2 rounded-full font-bold hover:bg-yellow-400 transition-colors"
                        >
                            Capturar y Fichar
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center p-6 w-full max-w-sm mx-auto">
            {/* Permission Status */}
            <div className="mb-4 flex items-center gap-2 text-sm">
                {coords?.accuracy ? (
                    coords.accuracy <= HIGH_ACCURACY_THRESHOLD ? (
                        <><MapPin className="w-4 h-4 text-green-500" /> <span className="text-green-500">Ubicación Precisa</span></>
                    ) : (
                        <><AlertTriangle className="w-4 h-4 text-yellow-500" /> <span className="text-yellow-500">Modo Evidencia</span></>
                    )
                ) : (
                    <><MapPinOff className="w-4 h-4 text-gray-500" /> <span className="text-gray-500">Buscando GPS...</span></>
                )}
            </div>

            {/* Scanner Area */}
            <div
                className={cn(
                    "relative flex items-center justify-center w-64 h-64 mb-8 select-none outline-none rounded-full transition-all",
                    status === "cooldown" && "opacity-50 cursor-not-allowed"
                )}
                onPointerDown={startScan}
                onPointerUp={cancelScan}
                onPointerLeave={cancelScan}
                onContextMenu={(e) => e.preventDefault()}
                style={{ touchAction: "none" }}
            >
                {/* Visual Rings (Same as before) */}
                <div className={cn(
                    "absolute inset-0 rounded-full border-4 transition-all duration-300",
                    status === "idle" && "border-gray-600",
                    status === "scanning" && "border-blue-500",
                    status === "success" && "border-green-500",
                    status === "cooldown" && "border-green-500",
                    status === "error" && "border-red-500"
                )} />

                <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                    <circle
                        cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="8" fill="transparent"
                        className={cn(
                            status === "idle" && "text-gray-700",
                            status === "scanning" && "text-blue-500",
                            status === "success" && "text-green-500",
                            status === "cooldown" && "text-green-500",
                            status === "error" && "text-red-500"
                        )}
                        strokeDasharray={2 * Math.PI * 120}
                        strokeDashoffset={2 * Math.PI * 120 * (1 - progress / 100)}
                        style={{ transition: "stroke-dashoffset 0.1s linear" }}
                    />
                </svg>

                {/* Icons */}
                <div className="relative z-10 p-8">
                    <AnimatePresence mode="wait">
                        {status === "success" || status === "cooldown" ? (
                            <motion.div key="success" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-green-500">
                                <CheckCircle size={80} />
                            </motion.div>
                        ) : status === "error" ? (
                            <motion.div key="error" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-red-500">
                                <XCircle size={80} />
                            </motion.div>
                        ) : (
                            <motion.div key="scan" animate={{ scale: status === "scanning" ? 1.05 : 1 }} className="w-20 h-20 rounded-full border-2 border-gray-500 flex items-center justify-center bg-gray-800">
                                {status === "scanning" ? (
                                    <div className="w-12 h-12 bg-blue-500/50 rounded-full animate-pulse" />
                                ) : (
                                    <div className="w-12 h-12 bg-gray-700 rounded-full" />
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Labels */}
            <div className="text-center space-y-2 h-24">
                <h2 className="text-xl font-semibold text-white">
                    {status === "idle" && "Mantén para Fichar"}
                    {status === "scanning" && "Verificando..."}
                    {status === "success" && "¡Registrado!"}
                    {status === "cooldown" && "Registrado"}
                    {status === "error" && "Error"}
                </h2>
                <p className="text-sm text-gray-400">
                    {status === "idle" && "Sistema Smart Evidence™ Activo"}
                    {status === "scanning" && "No sueltes..."}
                    {(status === "success" || status === "cooldown") && result?.timestamp && (
                        <span>{new Date(result.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    )}
                </p>
            </div>
        </div>
    );
};
