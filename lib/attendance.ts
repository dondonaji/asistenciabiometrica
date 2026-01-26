export type AttendanceResult = {
    success: boolean;
    timestamp: string;
    location?: {
        lat: number;
        lng: number;
    };
    message: string;
};

export async function registerAttendance(lat?: number, lng?: number): Promise<AttendanceResult> {
    // Simulate network delay (500ms - 1.5s) to feel "real"
    const delay = Math.random() * 1000 + 500;
    await new Promise((resolve) => setTimeout(resolve, delay));

    // Mock Success (95% chance)
    const isSuccess = Math.random() > 0.05;

    if (isSuccess) {
        return {
            success: true,
            timestamp: new Date().toISOString(),
            location: lat && lng ? { lat, lng } : undefined,
            message: "Asistencia registrada correctamente.",
        };
    } else {
        return {
            success: false,
            timestamp: new Date().toISOString(),
            message: "No se pudo verificar la identidad. Intente de nuevo.",
        };
    }
}
