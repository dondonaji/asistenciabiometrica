# 🛡️ Security Attendance System

> A biometrics-ready attendance tracking system with real-time photographic evidence, built for speed and reliability.

![Next.js 16](https://img.shields.io/badge/Next.js-16.1-black)
![Supabase](https://img.shields.io/badge/Backend-Supabase-green)
![Security](https://img.shields.io/badge/Security-Biometric-red)
![Status](https://img.shields.io/badge/Status-Active-success)

## 📋 Overview

**Asistencia Seguridad** is a specialized attendance management platform designed to prevent "buddy punching" and ensure accurate workforce logging. It leverages modern web technologies to capture, verify, and store attendance records with cryptographic proof and visual evidence.

The system is optimized for **Kiosk Mode**, allowing quick check-ins/check-outs on shared devices with high throughput.

## ✨ Key Features

-   **📸 Photographic Evidence**: Mandatory webcam capture during check-in using `react-webcam`.
-   **⚡ Live Synchronization**: Instant data replication to the dashboard via **Supabase Realtime**.
-   **🔐 Secure Logging**: Tamper-evident records stored in a robust PostgreSQL database.
-   **📱 Adaptive UI**: Built with **Radix UI** and **Tailwind CSS v4** for accessible, touch-friendly interactions.
-   **🚀 High Performance**: Zero-lag interface powered by **Next.js 16** with React Server Actions.

## 🛠️ Tech Stack

-   **Frontend**: Next.js 16 (App Router), React 19, Lucide Icons.
-   **Backend / DB**: Supabase (PostgreSQL + Auth + Storage).
-   **Styling**: Tailwind CSS v4, `tw-animate-css`.
-   **Hardware Integration**: Browser media stream API for camera access.

## 🚀 Getting Started

### Prerequisites
-   Node.js 18+ (LTS recommended)
-   A Supabase project with appropriate storage buckets configured.

### 1. Clone & Install
```bash
git clone https://github.com/dondonaji/asistencia-seguridad.git
cd asistencia-seguridad
npm install
```

### 2. Configure Environment
Create a `.env.local` file with your credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key
```

### 3. Run Development Server
```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to authorize the camera and start the kiosk.

## 📄 License
Private / Proprietary
