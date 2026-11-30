export type UserRole = 'patient' | 'doctor' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  passwordHash: string;
  createdAt: string;
  // Patient details
  age?: number;
  gender?: string;
  bloodType?: string;
  phone?: string;
  // Doctor details
  specialty?: string;
  hospital?: string;
  verified?: boolean;
}

export interface DifferentialDiagnosis {
  disease: string;
  probability: number;
}

export interface Consultation {
  id: string;
  patientId: string;
  patientName: string;
  patientAge: number;
  patientGender: string;
  symptoms: string[];
  additionalNotes?: string;
  predictedDisease: string;
  confidence: number;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  recommendation: string;
  differentialDiagnosis: DifferentialDiagnosis[];
  precautions: string[];
  urgency: string;
  disclaimer: string;
  // Doctor review section
  status: 'pending' | 'reviewed';
  doctorNotes?: string;
  doctorPrescription?: string;
  doctorId?: string;
  doctorName?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface Hospital {
  id: string;
  name: string;
  type: 'Hospital' | 'Clinic' | 'Pharmacy';
  address: string;
  phone: string;
  rating: number;
  lat: number;
  lng: number;
  specialties?: string[];
  bedsAvailable?: number;
}

export interface SystemSettings {
  aiModel: string;
  systemInstruction: string;
  maintenanceMode: boolean;
  emergencyContact: string;
}

export interface DashboardStats {
  totalPatients: number;
  totalDoctors: number;
  totalConsultations: number;
  pendingReviews: number;
  averageConfidence: number;
  diseaseDistribution: { disease: string; count: number }[];
  severityDistribution: { severity: string; count: number }[];
  consultationTrends: { date: string; count: number }[];
}
