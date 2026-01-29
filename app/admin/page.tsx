"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { MapPin, Clock, Smartphone, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type CheckRecord = {
    id: string;
    check_in_time: string;
    latitude: number | null;
    longitude: number | null;
    device_info: Record<string, unknown>; // Avoid 'any'
};

export default function AdminPage() {
    const [records, setRecords] = useState<CheckRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const fetchRecords = async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const { data, error } = await supabase
                .from("attendance_records")
                .select("*")
                .order("check_in_time", { ascending: false });

            if (error) {
                console.error("Error fetching:", error);
                setErrorMsg(error.message);
            } else {
                setRecords(data || []);
            }
        } catch (err) { // catch vars are unknown by default
            const message = err instanceof Error ? err.message : "Error desconocido de conexión";
            setErrorMsg(message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRecords();
    }, []);

    return (
        <div className="min-h-screen bg-background p-6 md:p-12">
            <div className="max-w-4xl mx-auto space-y-8">
                <header className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-white mb-2">
                            Dashboard de Asistencia <span className="text-sm font-normal text-muted-foreground ml-2">v1.1</span>
                        </h1>
                        <p className="text-muted-foreground">
                            Registro en tiempo real
                        </p>
                    </div>
                    <Button onClick={fetchRecords} variant="outline" size="icon">
                        <RefreshCcw className={loading ? "animate-spin" : ""} />
                    </Button>
                </header>

                <div className="grid gap-4">
                    {errorMsg && (
                        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm mb-4 space-y-2">
                            <p><strong>Error:</strong> {errorMsg}</p>
                            <div className="text-xs bg-black/20 p-2 rounded font-mono">
                                <p>Debug Info:</p>
                                <p>SUPABASE_URL: {process.env.NEXT_PUBLIC_SUPABASE_URL ? "✅ Configurado" : "❌ Faltante"}</p>
                                <p>ANON_KEY: {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "✅ Configurado" : "❌ Faltante"}</p>
                            </div>
                            <span className="opacity-70 text-xs">
                                Si dice "Faltante", debes agregar las variables en Vercel &rarr; Settings &rarr; Environment Variables y luego REDEPLOY (Redeployar).
                            </span>
                        </div>
                    )}

                    {records.length === 0 && !loading && !errorMsg && (
                        <div className="text-center py-20 text-muted-foreground">
                            No hay registros aún.
                        </div>
                    )}

                    {records.map((record) => (
                        <Card key={record.id} className="glass-card hover:bg-white/10 transition-colors border-white/5">
                            <CardContent className="flex flex-col md:flex-row items-start md:items-center justify-between p-6 gap-4">

                                {/* Time Info */}
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-primary/10 rounded-full text-primary">
                                        <Clock size={24} />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-white text-lg capitalize">
                                            {format(new Date(record.check_in_time), "EEEE, d MMMM", { locale: es })}
                                        </h3>
                                        <p className="text-2xl font-mono text-primary">
                                            {format(new Date(record.check_in_time), "HH:mm:ss")}
                                        </p>
                                    </div>
                                </div>

                                {/* Meta Info */}
                                <div className="space-y-2 text-sm text-right w-full md:w-auto">
                                    {record.latitude && record.longitude ? (
                                        <div className="flex items-center justify-end gap-2 text-emerald-400">
                                            <MapPin size={14} />
                                            <a
                                                href={`https://www.google.com/maps?q=${record.latitude},${record.longitude}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="hover:underline"
                                            >
                                                {record.latitude.toFixed(4)}, {record.longitude.toFixed(4)}
                                            </a>
                                        </div>
                                    ) : (
                                        <div className="text-muted-foreground flex items-center justify-end gap-2">
                                            <MapPin size={14} /> Sin ubicación
                                        </div>
                                    )}

                                    <div className="flex items-center justify-end gap-2 text-muted-foreground text-xs">
                                        <Smartphone size={12} />
                                        <span className="max-w-[150px] truncate">
                                            {record.device_info?.platform || "Desconocido"} - {record.device_info?.userAgent?.substring(0, 20)}...
                                        </span>
                                    </div>
                                </div>

                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}
