# Healthcare Decision Support System

An AI-powered full-stack Healthcare Decision Support System built with React, TypeScript, Express, PostgreSQL (Drizzle ORM), and the Google Gemini API. It provides symptom-based triage and diagnostic insights for patients, clinical review workflows for doctors, hospital discovery, and system analytics for administrators.

> **Medical Disclaimer:** This application is a clinical decision support and educational tool. AI-generated predictions and recommendations do not replace professional medical advice, clinical examination, or official diagnosis.

---

## Features

### Patient Portal
- **AI Symptom Checker:** Select preset symptoms or enter custom symptoms with additional clinical notes to receive structured diagnostic insights (predicted condition, confidence score, severity level, differential diagnoses, precautions, urgency, and care recommendations).
- **Rule-Based Fallback Engine:** Automatically provides clinical rule-based triage results if the Gemini API key is unavailable or fails.
- **Consultation History:** Save AI diagnostic reports, track review status (`pending` / `reviewed`), and view doctor notes and prescriptions.
- **Hospital & Clinic Finder:** Search nearby hospitals, clinics, and pharmacies with specialty filters, bed availability checks, and GPS distance calculation.

### Doctor Portal
- **Pending & Reviewed Consultations:** Inspect patient symptoms, AI triage summaries, and clinical notes.
- **Clinical Review & Prescriptions:** Add physician review notes and issue prescriptions to patient reports.
- **Patient Roster:** View patient profiles, consultation counts, and recent activity.

### Admin Portal
- **Analytics Dashboard:** Track total patients, doctors, consultations, pending reviews, average AI confidence, disease distribution, severity breakdown, and 7-day consultation trends.
- **User & Doctor Verification:** Manage system users and verify registered doctors.
- **Hospital Management:** Add, update, or remove hospitals, clinics, and pharmacies.
- **AI & System Settings:** Configure the Gemini model, custom system instructions, emergency contact number, and maintenance mode.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Motion (`motion/react`)
- **Backend:** Node.js, Express, TypeScript (`tsx`)
- **AI Integration:** Google GenAI SDK (`@google/genai`) using structured JSON schema responses
- **Database:** PostgreSQL with Drizzle ORM (`drizzle-orm`, `drizzle-kit`, `pg`)
- **Authentication:** JWT (`HS256`) + Firebase Admin SDK token verification support

---

## Project Structure

```text
├── server.ts                  # Express backend, API routes, AI prediction & Vite integration
├── index.html                 # HTML entry point
├── metadata.json              # App metadata & capabilities
├── package.json               # Dependencies and npm scripts
├── .env.example               # Environment variable template
└── src/
    ├── App.tsx                # Main React application and role-based views
    ├── types.ts               # Shared TypeScript interfaces
    ├── components/
    │   ├── Navbar.tsx         # Navigation bar
    │   ├── SymptomChecker.tsx # Symptom input & AI diagnostic display
    │   ├── PatientHistory.tsx # Saved consultations & doctor prescriptions
    │   ├── HospitalFinder.tsx # Geolocation-enabled hospital & clinic locator
    │   ├── DoctorPortal.tsx   # Doctor review queue & patient roster
    │   └── AdminPortal.tsx    # Analytics, user verification, hospitals & AI settings
    ├── db/
    │   ├── index.ts           # PostgreSQL connection pool & Drizzle instance
    │   ├── schema.ts          # Database tables (users, consultations, hospitals, settings)
    │   ├── drizzle.config.ts  # Drizzle Kit configuration
    │   └── seed.ts            # Initial database seeding script
    └── lib/
        └── firebase-admin.ts  # Firebase Admin SDK initialization
