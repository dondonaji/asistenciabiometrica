import { supabase } from "@/lib/supabase/client";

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
};

export async function registerAttendance(
    lat?: number,
    lng?: number,
    accuracy?: number,
    evidenceUrl?: string | null,
    employeeName?: string // New Parameter
): Promise<AttendanceResult> {

    // Determine risk level based on inputs
    let risk_level = 'low';
    if (!lat || !lng) risk_level = 'high';
    else if ((accuracy || 0) > 100) risk_level = 'medium';

    // Force high risk if no location but evidence provided (Manual override)
    if (!lat && evidenceUrl) risk_level = 'high';

    try {
        const { error } = await supabase
            .from('attendance_records')
            .insert([
                {
                    latitude: lat || null,
                    longitude: lng || null,
                    accuracy_meters: accuracy || null,
                    evidence_url: evidenceUrl || null,
                    employee_name: employeeName || "Anonimo",
                    risk_level: risk_level,
                    device_info: {
                        userAgent: navigator.userAgent,
                        platform: navigator.platform,
                        language: navigator.language,
                        vendor: navigator.vendor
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
            risk_level: risk_level as any,
            message: "Asistencia registrada correctamente.",
        };

    } catch (error) {
        console.error("Error registering attendance:", error);
        return {
            success: false,
            timestamp: new Date().toISOString(),
            message: "Error al guardar en base de datos. Intente de nuevo.",
        };
    }
}
