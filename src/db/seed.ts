import { db, pool } from './index.ts';
import { users, consultations, hospitals, settings } from './schema.ts';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'HEALTH_SALT_123').digest('hex');
}

async function ensureDatabaseTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id text PRIMARY KEY,
      uid text UNIQUE,
      email text NOT NULL UNIQUE,
      name text NOT NULL,
      role text NOT NULL,
      password_hash text,
      created_at text NOT NULL,
      age integer,
      gender text,
      blood_type text,
      phone text,
      specialty text,
      hospital text,
      verified boolean
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS settings (
      id integer PRIMARY KEY DEFAULT 1,
      ai_model text NOT NULL,
      system_instruction text NOT NULL,
      maintenance_mode boolean NOT NULL DEFAULT false,
      emergency_contact text NOT NULL
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS hospitals (
      id text PRIMARY KEY,
      name text NOT NULL,
      type text NOT NULL,
      address text NOT NULL,
      phone text,
      rating double precision NOT NULL,
      lat double precision NOT NULL,
      lng double precision NOT NULL,
      specialties jsonb,
      beds_available integer
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS consultations (
      id text PRIMARY KEY,
      patient_id text NOT NULL REFERENCES users(id),
      patient_name text NOT NULL,
      patient_age integer NOT NULL,
      patient_gender text NOT NULL,
      symptoms jsonb NOT NULL,
      additional_notes text,
      predicted_disease text NOT NULL,
      confidence integer NOT NULL,
      severity text NOT NULL,
      recommendation text NOT NULL,
      differential_diagnosis jsonb NOT NULL,
      precautions jsonb NOT NULL,
      urgency text NOT NULL,
      disclaimer text NOT NULL,
      status text NOT NULL,
      doctor_notes text,
      doctor_prescription text,
      doctor_id text,
      doctor_name text,
      reviewed_at text,
      created_at text NOT NULL
    );
  `);
}

export async function seedDatabase() {
  try {
    console.log('Validating/Seeding Indian healthcare database...');
    await ensureDatabaseTables();

    // 1. Seed or Update Settings
    const existingSettings = await db.select().from(settings).limit(1);
    const defaultSettings = {
      id: 1,
      aiModel: 'gemini-3.5-flash',
      systemInstruction: 'You are a professional medical decision support AI tailored for healthcare contexts, including India. Analyze symptoms and provide possible diagnoses with confidence, severity, and healthcare recommendations. Specify common Indian trade names or generic alternatives where relevant (e.g., Paracetamol, Cetirizine, ORS). Emphasize that this is decision support and they must seek professional medical advice.',
      maintenanceMode: false,
      emergencyContact: '112', // National emergency number in India
    };

    if (existingSettings.length === 0) {
      await db.insert(settings).values(defaultSettings);
    } else {
      await db.update(settings).set(defaultSettings).where(eq(settings.id, 1));
    }

    // 2. Clear old SF hospitals and seed Indian hospitals
    await db.delete(hospitals);

    const seededHospitals = [
      {
        id: 'hosp-1',
        name: 'AIIMS (All India Institute of Medical Sciences)',
        type: 'Hospital' as const,
        address: 'Ansari Nagar East, Near Safdarjung Clay Ground, New Delhi, Delhi 110029',
        phone: '+91 11-2658-8500',
        rating: 4.8,
        lat: 28.5672,
        lng: 77.2100,
        specialties: ['Emergency Medicine', 'Cardiology', 'Neurology', 'Pediatrics', 'General Medicine'],
        bedsAvailable: 150,
      },
      {
        id: 'hosp-2',
        name: 'Apollo Hospital Indraprastha',
        type: 'Hospital' as const,
        address: 'Sarita Vihar, Delhi Mathura Road, New Delhi, Delhi 110076',
        phone: '+91 11-7179-1090',
        rating: 4.7,
        lat: 28.5363,
        lng: 77.2869,
        specialties: ['Cardiology', 'Oncology', 'Organ Transplant', 'Emergency Care'],
        bedsAvailable: 45,
      },
      {
        id: 'hosp-3',
        name: 'Fortis Memorial Research Institute',
        type: 'Hospital' as const,
        address: 'Sector 44, Opposite HUDA City Centre Metro Station, Gurugram, Haryana 122002',
        phone: '+91 124-716-2200',
        rating: 4.6,
        lat: 28.4552,
        lng: 77.0725,
        specialties: ['Neurology', 'Orthopedics', 'Cardiology', 'Pediatrics'],
        bedsAvailable: 28,
      },
      {
        id: 'hosp-4',
        name: 'Max Super Speciality Hospital',
        type: 'Hospital' as const,
        address: 'No. 1 & 2, Press Enclave Road, Saket, New Delhi, Delhi 110017',
        phone: '+91 11-2651-5050',
        rating: 4.5,
        lat: 28.5284,
        lng: 77.2193,
        specialties: ['Cardiology', 'Oncology', 'Pulmonology', 'Obstetrics & Gynecology'],
        bedsAvailable: 32,
      },
      {
        id: 'hosp-5',
        name: 'Medanta - The Medicity',
        type: 'Hospital' as const,
        address: 'CH Baktawar Singh Road, Sector 38, Gurugram, Haryana 122001',
        phone: '+91 124-414-1414',
        rating: 4.7,
        lat: 28.4239,
        lng: 77.0401,
        specialties: ['Organ Transplant', 'Cardiology', 'Internal Medicine', 'Gastroenterology'],
        bedsAvailable: 85,
      },
      {
        id: 'hosp-6',
        name: 'Apollo Pharmacy & Wellness Clinic',
        type: 'Pharmacy' as const,
        address: 'E-Block, Connaught Place, Inner Circle, New Delhi, Delhi 110001',
        phone: '+91 11-2341-2291',
        rating: 4.4,
        lat: 28.6304,
        lng: 77.2177,
        specialties: ['Medicines', 'Vaccinations', 'Blood Pressure Check', 'Glucose Monitoring'],
        bedsAvailable: 0,
      },
      {
        id: 'hosp-7',
        name: 'Safdarjung Hospital Emergency Clinic',
        type: 'Clinic' as const,
        address: 'Ansari Nagar East, Safdarjung, New Delhi, Delhi 110029',
        phone: '+91 11-2673-0000',
        rating: 4.2,
        lat: 28.5695,
        lng: 77.2078,
        specialties: ['Trauma Center', 'General OPD', 'Vaccination'],
        bedsAvailable: 15,
      }
    ];

    for (const h of seededHospitals) {
      await db.insert(hospitals).values(h);
    }

    // 3. Seed Users if not already present
    const defaultPasswordHash = hashPassword('password123');
    const existingUsers = await db.select().from(users).limit(1);
    if (existingUsers.length === 0) {
      const seededUsers = [
        {
          id: 'patient-1',
          email: 'patient@health.org',
          name: 'Aarav Sharma',
          role: 'patient' as const,
          passwordHash: defaultPasswordHash,
          age: 32,
          gender: 'Male',
          bloodType: 'B+',
          phone: '+91 9876543210',
          createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: 'doctor-1',
          email: 'doctor@health.org',
          name: 'Dr. Sarah Jenkins',
          role: 'doctor' as const,
          passwordHash: defaultPasswordHash,
          specialty: 'General Medicine',
          hospital: 'Apollo Hospital Indraprastha',
          verified: true,
          phone: '+91 9988776655',
          createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: 'doctor-2',
          email: 'vance@health.org',
          name: 'Dr. Marcus Vance',
          role: 'doctor' as const,
          passwordHash: defaultPasswordHash,
          specialty: 'Pediatrics',
          hospital: 'AIIMS New Delhi',
          verified: true,
          phone: '+91 8877665544',
          createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: 'admin-1',
          email: 'admin@health.org',
          name: 'System Admin',
          role: 'admin' as const,
          passwordHash: defaultPasswordHash,
          createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
        }
      ];

      for (const u of seededUsers) {
        await db.insert(users).values(u);
      }
    }

    // 4. Seed Consultations if not already present
    const existingConsultations = await db.select().from(consultations).limit(1);
    if (existingConsultations.length === 0) {
      const seededConsultations = [
        {
          id: 'consult-1',
          patientId: 'patient-1',
          patientName: 'Aarav Sharma',
          patientAge: 32,
          patientGender: 'Male',
          symptoms: ['Fever', 'Dry Cough', 'Fatigue', 'Loss of Taste'],
          additionalNotes: 'Symptoms started 3 days ago after traveling to NCR.',
          predictedDisease: 'Mild COVID-19 / Influenza',
          confidence: 89,
          severity: 'Medium' as const,
          recommendation: 'Get ample rest, isolate from family, stay hydrated with Electral/ORS, and monitor oxygen levels using a pulse oximeter.',
          differentialDiagnosis: [
            { disease: 'COVID-19', probability: 89 },
            { disease: 'Influenza (Flu)', probability: 65 },
            { disease: 'Common Cold', probability: 25 }
          ],
          precautions: [
            'Wear a high-filtration mask (N95) if around others',
            'Isolate in a well-ventilated room',
            'Hydrate with fluids like ORS or warm water'
          ],
          urgency: 'Standard telemedicine consult or outpatient clinic visit recommended.',
          disclaimer: 'This is an AI-powered decision support analysis and does not replace professional medical diagnosis.',
          status: 'reviewed' as const,
          doctorNotes: 'Patient reviewed via video consult. Confirmed mild symptoms. Advised RT-PCR test to confirm. Standard Paracetamol prescribed for fever.',
          doctorPrescription: 'Paracetamol 650mg thrice daily as needed. RT-PCR Test.',
          doctorId: 'doctor-1',
          doctorName: 'Dr. Sarah Jenkins',
          reviewedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
        }
      ];

      for (const c of seededConsultations) {
        await db.insert(consultations).values(c);
      }
    }

    console.log('Database seeding completed successfully for Indian medical ecosystem.');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}
