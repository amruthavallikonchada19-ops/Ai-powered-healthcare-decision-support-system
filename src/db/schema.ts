import { pgTable, serial, text, integer, boolean, timestamp, jsonb, doublePrecision } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Define the 'users' table.
export const users = pgTable('users', {
  id: text('id').primaryKey(), // We can use the existing 'user-...' uuid or Firebase UID
  uid: text('uid').unique(), // For optional Firebase Auth UID mapping
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').$type<'patient' | 'doctor' | 'admin'>().notNull(),
  passwordHash: text('password_hash'), // For compatibility with the password login
  createdAt: text('created_at').notNull(),
  age: integer('age'),
  gender: text('gender'),
  bloodType: text('blood_type'),
  phone: text('phone'),
  specialty: text('specialty'),
  hospital: text('hospital'),
  verified: boolean('verified'),
});

// Define the 'consultations' table.
export const consultations = pgTable('consultations', {
  id: text('id').primaryKey(),
  patientId: text('patient_id').references(() => users.id).notNull(),
  patientName: text('patient_name').notNull(),
  patientAge: integer('patient_age').notNull(),
  patientGender: text('patient_gender').notNull(),
  symptoms: jsonb('symptoms').$type<string[]>().notNull(), // text array / string[]
  additionalNotes: text('additional_notes'),
  predictedDisease: text('predicted_disease').notNull(),
  confidence: integer('confidence').notNull(),
  severity: text('severity').$type<'Low' | 'Medium' | 'High' | 'Critical'>().notNull(),
  recommendation: text('recommendation').notNull(),
  differentialDiagnosis: jsonb('differential_diagnosis').$type<{ disease: string; probability: number }[]>().notNull(),
  precautions: jsonb('precautions').$type<string[]>().notNull(),
  urgency: text('urgency').notNull(),
  disclaimer: text('disclaimer').notNull(),
  status: text('status').$type<'pending' | 'reviewed'>().notNull(),
  doctorNotes: text('doctor_notes'),
  doctorPrescription: text('doctor_prescription'),
  doctorId: text('doctor_id'),
  doctorName: text('doctor_name'),
  reviewedAt: text('reviewed_at'),
  createdAt: text('created_at').notNull(),
});

// Define the 'hospitals' table.
export const hospitals = pgTable('hospitals', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type').$type<'Hospital' | 'Clinic' | 'Pharmacy'>().notNull(),
  address: text('address').notNull(),
  phone: text('phone'),
  rating: doublePrecision('rating').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  specialties: jsonb('specialties').$type<string[]>(),
  bedsAvailable: integer('beds_available'),
});

// Define the 'settings' table.
export const settings = pgTable('settings', {
  id: integer('id').primaryKey().default(1),
  aiModel: text('ai_model').notNull(),
  systemInstruction: text('system_instruction').notNull(),
  maintenanceMode: boolean('maintenance_mode').notNull().default(false),
  emergencyContact: text('emergency_contact').notNull(),
});

// Define relations
export const usersRelations = relations(users, ({ many }) => ({
  consultations: many(consultations),
}));

export const consultationsRelations = relations(consultations, ({ one }) => ({
  patient: one(users, {
    fields: [consultations.patientId],
    references: [users.id],
  }),
}));
