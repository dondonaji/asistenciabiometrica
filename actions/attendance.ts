"use server";

import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";

// Initialize Supabase Admin Client (Service Role) - SECURITY CRITICAL
// We need Service Role to write freely if RLS policies are strict, 
// or we can use the strict client if the user is authenticated.
// For now, assuming anonymous/public insert or client-side auth is passed.
// BETTER: Use standard client and rely on RLS, but for IP check we need server execution.

// NOTE: Ensure these env vars are set in Vercel
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const trustedIps = process.env.TRUSTED_CORPORATE_IPS || "";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type AttendanceResult = {
    success: boolean;
    timestamp: string;
    location?: {
        lat: number;
        lng: number;
        accuracy?: number;
    };
    risk_level?: 'low' | 'medium' | 'high';
    message: string;
    is_trusted_ip?: boolean;
};

export async function submitAttendance(
    lat?: number,
    lng?: number,
    accuracy?: number,
    evidenceUrl?: string | null,
    clientInfo?: any
): Promise<AttendanceResult> {

    // 1. Get Real IP
    const headersList = await headers();
    const forwardedFor = headersList.get("x-forwarded-for");
    const realIp = forwardedFor ? forwardedFor.split(',')[0].trim() : "0.0.0.0";

    // 2. Check Trust Status
    const trustedList = trustedIps.split(',').map(ip => ip.trim());
    const isTrustedIp = trustedList.includes(realIp);

    // 3. Determine Risk Level
    let risk_level: 'low' | 'medium' | 'high' = 'low';

    if (isTrustedIp) {
        // Trusted IP overrides GPS issues
        risk_level = 'low';
    } else {
        // Normal logic
        if (!lat || !lng) risk_level = 'high';
        else if ((accuracy || 0) > 100) risk_level = 'medium';

        // Manual override if evidence is forced
        if (!lat && evidenceUrl) risk_level = 'high';
    }

    // 4. Validate Logic (Server-side enforcement)
    // If high risk (no GPS, no Trust) and NO evidence -> Block or Flag?
    // We'll Flag for now to allow entry but mark as suspicious if they bypassed UI.

    try {
        const { error } = await supabase
            .from('attendance_records')
            .insert([
                {
                    latitude: lat || null,
                    longitude: lng || null,
                    accuracy_meters: accuracy || null,
                    evidence_url: evidenceUrl || null,
                    risk_level: risk_level,
                    ip_address: realIp, // Store IP for audit
                    is_trusted_ip: isTrustedIp, // New column helpful for analytics
                    device_info: {
                        ...clientInfo,
                        server_detected_ip: realIp
                    }
                },
            ]);

        if (error) {
            console.error("Supabase error:", error);
            throw error;
        }

        return {
            success: true,
            timestamp: new Date().toISOString(),
            location: lat && lng ? { lat, lng, accuracy } : undefined,
            risk_level: risk_level,
            is_trusted_ip: isTrustedIp,
            message: isTrustedIp
                ? "Asistencia registrada (Red Segura 🛡️)"
                : "Asistencia registrada correctamente.",
        };

    } catch (error) {
        console.error("Error submitting attendance:", error);
        return {
            success: false,
            timestamp: new Date().toISOString(),
            message: "Error al guardar en servidor.",
        };
    }
}
