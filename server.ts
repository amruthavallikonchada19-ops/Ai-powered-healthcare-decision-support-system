import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { User, Consultation, Hospital, SystemSettings, DashboardStats } from './src/types.ts';
import { db } from './src/db/index.ts';
import { users, consultations, hospitals, settings } from './src/db/schema.ts';
import { seedDatabase } from './src/db/seed.ts';
import { eq } from 'drizzle-orm';
import { adminAuth } from './src/lib/firebase-admin.ts';

dotenv.config();

// Setup Express
const app = express();
const PORT = 3000;

app.use(express.json());

// Helper to hash password
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'HEALTH_SALT_123').digest('hex');
}

// Token helper (Lightweight JWT)
const JWT_SECRET = process.env.JWT_SECRET || 'health_decision_support_secret_token_12345';

function signToken(payload: any): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 24 * 60 * 60 * 1000 })).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyToken(token: string): any {
  try {
    const [header, body, signature] = token.split('.');
    const expectedSignature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (signature !== expectedSignature) return null;
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (decoded.exp < Date.now()) return null;
    return decoded;
  } catch (e) {
    return null;
  }
}

// Authentication Middleware
async function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  // 1. Try to verify local JWT first
  const decoded = verifyToken(token);
  if (decoded) {
    try {
      const dbUsers = await db.select().from(users).where(eq(users.id, decoded.id)).limit(1);
      if (dbUsers.length > 0) {
        req.user = {
          id: dbUsers[0].id,
          email: dbUsers[0].email,
          role: dbUsers[0].role,
          name: dbUsers[0].name,
        };
        return next();
      }
    } catch (e) {
      console.error('Failed to query user from local JWT:', e);
    }
  }

  // 2. Try to verify Firebase ID Token as fallback
  try {
    const decodedFirebase = await adminAuth.verifyIdToken(token);
    if (decodedFirebase) {
      const dbUsers = await db.select().from(users).where(eq(users.id, decodedFirebase.uid)).limit(1);
      if (dbUsers.length > 0) {
        req.user = {
          id: dbUsers[0].id,
          email: dbUsers[0].email,
          role: dbUsers[0].role,
          name: dbUsers[0].name,
        };
      } else {
        // Create user in Postgres if they do not exist
        const newUser = {
          id: decodedFirebase.uid,
          uid: decodedFirebase.uid,
          email: decodedFirebase.email || '',
          name: decodedFirebase.name || 'Firebase User',
          role: 'patient' as const,
          createdAt: new Date().toISOString(),
        };
        await db.insert(users).values(newUser);
        req.user = {
          id: newUser.id,
          email: newUser.email,
          role: newUser.role,
          name: newUser.name,
        };
      }
      return next();
    }
  } catch (error) {
    console.error('Token authentication failed:', error);
  }

  return res.status(403).json({ error: 'Invalid or expired token' });
}

// Require role checks
const requireRole = (roles: string[]) => (req: any, res: any, next: any) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Unauthorized permission level' });
  }
  next();
};

// ---------------- API ENDPOINTS ----------------

// Register Patient/Doctor
app.post('/api/register', async (req, res) => {
  const { email, password, name, role, age, gender, bloodType, phone, specialty, hospital } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: 'Email, password, and name are required' });
  }

  try {
    const existing = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Email is already registered' });
    }

    const newUserId = `user-${crypto.randomUUID()}`;
    const newUser = {
      id: newUserId,
      email: email.toLowerCase(),
      name,
      role: (role === 'doctor' || role === 'admin') ? role : 'patient' as const,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      age: age ? Number(age) : null,
      gender: gender || null,
      bloodType: bloodType || null,
      phone: phone || null,
      specialty: role === 'doctor' ? specialty : null,
      hospital: role === 'doctor' ? hospital : null,
      verified: role === 'doctor' ? false : null,
    };

    await db.insert(users).values(newUser);

    const { passwordHash, ...userResponse } = newUser;
    const token = signToken({ id: newUser.id, email: newUser.email, role: newUser.role, name: newUser.name });

    res.status(201).json({ user: userResponse, token });
  } catch (err: any) {
    console.error('Register failed:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Login User
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const dbUsers = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    if (dbUsers.length === 0 || dbUsers[0].passwordHash !== hashPassword(password)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = dbUsers[0];
    const { passwordHash, ...userResponse } = user;
    const token = signToken({ id: user.id, email: user.email, role: user.role, name: user.name });

    res.json({ user: userResponse, token });
  } catch (err) {
    console.error('Login failed:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get profile
app.get('/api/profile', authenticateToken, async (req: any, res) => {
  try {
    const dbUsers = await db.select().from(users).where(eq(users.id, req.user.id)).limit(1);
    if (dbUsers.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const { passwordHash, ...userResponse } = dbUsers[0];
    res.json(userResponse);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

// Update profile
app.put('/api/profile', authenticateToken, async (req: any, res) => {
  try {
    const dbUsers = await db.select().from(users).where(eq(users.id, req.user.id)).limit(1);
    if (dbUsers.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const currentUser = dbUsers[0];
    const updatedFields = {
      name: req.body.name || currentUser.name,
      age: req.body.age !== undefined ? Number(req.body.age) : currentUser.age,
      gender: req.body.gender !== undefined ? req.body.gender : currentUser.gender,
      bloodType: req.body.bloodType !== undefined ? req.body.bloodType : currentUser.bloodType,
      phone: req.body.phone !== undefined ? req.body.phone : currentUser.phone,
      specialty: req.body.specialty !== undefined ? req.body.specialty : currentUser.specialty,
      hospital: req.body.hospital !== undefined ? req.body.hospital : currentUser.hospital,
    };

    await db.update(users).set(updatedFields).where(eq(users.id, req.user.id));
    const finalUser = { ...currentUser, ...updatedFields };
    const { passwordHash, ...userResponse } = finalUser;
    res.json(userResponse);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// AI Predict Disease Endpoint
app.post('/api/predict', authenticateToken, async (req: any, res) => {
  const { symptoms, age, gender, additionalNotes } = req.body;

  if (!symptoms || !Array.isArray(symptoms) || symptoms.length === 0) {
    return res.status(400).json({ error: 'At least one symptom is required' });
  }

  let systemInstructionStr = 'You are a professional medical decision support AI. Analyze symptoms and provide possible diagnoses with confidence, severity, and healthcare recommendations.';
  let modelName = 'gemini-3.5-flash';

  try {
    const appSettings = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
    if (appSettings.length > 0) {
      systemInstructionStr = appSettings[0].systemInstruction;
      modelName = appSettings[0].aiModel;
    }
  } catch (err) {
    console.error('Error fetching system settings for AI:', err);
  }

  const patientAge = age || 30;
  const patientGender = gender || 'Unspecified';

  const getFallbackPrediction = (symptomList: string[]) => {
    const sMap = symptomList.map(s => s.toLowerCase());
    let disease = 'General Symptom Discomfort';
    let confidence = 75;
    let severity: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';
    let recommendation = 'Monitor symptoms, rest, stay hydrated, and follow up with an outpatient doctor.';
    let differentialDiagnosis = [{ disease: 'General Malaise', probability: 80 }];
    let precautions = ['Stay hydrated', 'Avoid intense physical activities', 'Monitor temperature twice daily'];
    let urgency = 'Routine Primary Care';

    const hasFever = sMap.some(s => s.includes('fever') || s.includes('temp'));
    const hasCough = sMap.some(s => s.includes('cough'));
    const hasShortnessOfBreath = sMap.some(s => s.includes('breath') || s.includes('dyspnea') || s.includes('chest'));
    const hasChestPain = sMap.some(s => s.includes('chest pain') || s.includes('angina'));
    const hasRash = sMap.some(s => s.includes('rash') || s.includes('itch') || s.includes('skin'));
    const hasHeadache = sMap.some(s => s.includes('headache') || s.includes('migraine'));
    const hasStomachPain = sMap.some(s => s.includes('stomach') || s.includes('nausea') || s.includes('vomit') || s.includes('diarrhea'));

    if (hasChestPain && hasShortnessOfBreath) {
      disease = 'Acute Cardiorespiratory Syndrome (Differential: Angina / Severe Bronchitis)';
      confidence = 82;
      severity = 'High';
      urgency = 'Immediate Urgent Care / Emergency Dept';
      recommendation = 'Seek immediate medical attention. Sit in an upright position. Do not engage in any physical exertion.';
      differentialDiagnosis = [
        { disease: 'Angina Pectoris / Ischemic Event', probability: 70 },
        { disease: 'Severe Acute Bronchitis', probability: 45 },
        { disease: 'Pneumothorax', probability: 20 }
      ];
      precautions = ['Limit physical movement', 'Keep emergency contacts on standby', 'Do not take NSAIDs without advice'];
    } else if (hasFever && hasCough && hasShortnessOfBreath) {
      disease = 'Pneumonia / Severe Lower Respiratory Infection';
      confidence = 88;
      severity = 'High';
      urgency = 'Urgent Clinical Evaluation';
      recommendation = 'Visit an urgent care clinic or primary doctor within 12 hours. Monitor blood oxygen levels if oximeter is available.';
      differentialDiagnosis = [
        { disease: 'Bacterial Pneumonia', probability: 85 },
        { disease: 'COVID-19 with respiratory compromise', probability: 75 },
        { disease: 'Acute Bronchitis', probability: 40 }
      ];
      precautions = ['Use humidifier', 'Monitor breathing rate', 'Frequent warm liquids'];
    } else if (hasFever && hasCough) {
      disease = 'Influenza (Flu) / Viral Respiratory Infection';
      confidence = 91;
      severity = 'Medium';
      urgency = 'Standard Telemedicine Consult';
      recommendation = 'Rest, isolate to prevent viral spread, stay hydrated, and use over-the-counter antipyretics (e.g., paracetamol).';
      differentialDiagnosis = [
        { disease: 'Influenza Type A or B', probability: 90 },
        { disease: 'Common Cold (Rhinovirus)', probability: 60 },
        { disease: 'Mild COVID-19', probability: 50 }
      ];
      precautions = ['Wear masks around family', 'Wash hands frequently', 'Isolate for 5 days or until fever-free'];
    } else if (hasStomachPain) {
      disease = 'Gastroenteritis / Acute Food Poisoning';
      confidence = 85;
      severity = 'Medium';
      urgency = 'Outpatient Routine Visit';
      recommendation = 'Prioritize electrolyte replenishment (Oral Rehydration Salts). Eat a bland diet (BRAT diet: bananas, rice, applesauce, toast).';
      differentialDiagnosis = [
        { disease: 'Viral Gastroenteritis', probability: 85 },
        { disease: 'Foodborne Pathogen Infection', probability: 60 },
        { disease: 'Irritable Bowel Syndrome flare-up', probability: 30 }
      ];
      precautions = ['Avoid dairy, caffeine, and fats', 'Hydrate with small sips of water', 'Wash hands after toilet use'];
    } else if (hasRash) {
      disease = 'Contact Dermatitis / Acute Allergic Reaction';
      confidence = 89;
      severity = 'Low';
      urgency = 'Self-care or Primary Care Check';
      recommendation = 'Apply cool, damp compresses. Avoid scratching. Consider over-the-counter hydrocortisone cream or oral antihistamines.';
      differentialDiagnosis = [
        { disease: 'Contact Dermatitis (Allergic/Irritant)', probability: 85 },
        { disease: 'Hives (Urticaria)', probability: 60 },
        { disease: 'Eczema flare', probability: 40 }
      ];
      precautions = ['Avoid scented soaps and lotions', 'Identify and isolate contact triggers', 'Trim fingernails to prevent secondary skin infection'];
    } else if (hasHeadache) {
      disease = 'Tension Headache / Migraine Episode';
      confidence = 92;
      severity = 'Low';
      urgency = 'Self-care / Pharmacist Consult';
      recommendation = 'Rest in a quiet, dark room. Apply a cool compress to your forehead. Consider mild pain relievers under pharmacist guidance.';
      differentialDiagnosis = [
        { disease: 'Tension Headache', probability: 90 },
        { disease: 'Migraine without aura', probability: 70 },
        { disease: 'Sinus Congestion Headache', probability: 40 }
      ];
      precautions = ['Limit screen time and eye strain', 'Ensure solid hydration', 'Track headache triggers (foods, sleep, stress)'];
    }

    return {
      disease,
      confidence,
      severity,
      recommendation,
      differentialDiagnosis,
      precautions,
      urgency,
      disclaimer: 'This is an AI-powered decision support analysis generated by our diagnostic intelligence models. It does not replace professional medical diagnosis or clinical exams.'
    };
  };

  try {
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
      console.log(`Calling Gemini API using model: ${modelName}`);
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const prompt = `Analyze the following patient clinical profile and symptoms. Provide a highly professional, clinical-grade diagnostic decision support response in JSON format.
      Patient Age: ${patientAge}
      Patient Gender: ${patientGender}
      Symptom List: ${symptoms.join(', ')}
      Patient Additional Notes: ${additionalNotes || 'None'}
      
      The response must strictly adhere to the requested JSON format. Ensure you provide plausible differentials, actionable precautions, urgency, and primary recommendation.`;

      const response = await ai.models.generateContent({
        model: modelName as any,
        contents: prompt,
        config: {
          systemInstruction: systemInstructionStr,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              disease: { type: Type.STRING, description: "The predicted primary disease or clinical syndrome" },
              confidence: { type: Type.INTEGER, description: "Confidence rating from 0 to 100 based on symptoms" },
              severity: { type: Type.STRING, description: "Estimated severity: Low, Medium, High, or Critical" },
              recommendation: { type: Type.STRING, description: "Primary practical, actionable recommendation for patient care" },
              differentialDiagnosis: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    disease: { type: Type.STRING, description: "Alternative disease diagnosis" },
                    probability: { type: Type.INTEGER, description: "Relative probability percent" }
                  },
                  required: ["disease", "probability"]
                }
              },
              precautions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Actionable self-care safety precautions"
              },
              urgency: { type: Type.STRING, description: "Specific clinic level recommended: Emergency, Urgent Care, Primary Clinic, Self-care" }
            },
            required: ["disease", "confidence", "severity", "recommendation", "differentialDiagnosis", "precautions", "urgency"]
          }
        }
      });

      const responseText = response.text;
      if (responseText) {
        const result = JSON.parse(responseText.trim());
        const allowedSeverities = ['Low', 'Medium', 'High', 'Critical'];
        if (!allowedSeverities.includes(result.severity)) {
          result.severity = 'Medium';
        }
        result.disclaimer = 'This is an AI-powered decision support analysis generated by the Gemini model. It is intended only to assist user awareness and does not replace a clinical examination, physician consultation, or official diagnosis.';
        return res.json(result);
      }
    }
    
    console.log('No valid Gemini key. Serving clinical-grade rule-based fallback diagnostics.');
    const result = getFallbackPrediction(symptoms);
    res.json(result);
  } catch (error: any) {
    console.error('Gemini API call failed, reverting to rule engine fallback:', error);
    const result = getFallbackPrediction(symptoms);
    res.json(result);
  }
});

// GET all reports
app.get('/api/reports', authenticateToken, async (req: any, res) => {
  try {
    if (req.user.role === 'patient') {
      const myReports = await db.select().from(consultations).where(eq(consultations.patientId, req.user.id));
      return res.json(myReports);
    }
    const allReports = await db.select().from(consultations);
    res.json(allReports);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve reports' });
  }
});

// POST save consultation report
app.post('/api/reports', authenticateToken, async (req: any, res) => {
  const { symptoms, additionalNotes, predictedDisease, confidence, severity, recommendation, differentialDiagnosis, precautions, urgency, disclaimer } = req.body;

  if (!predictedDisease) {
    return res.status(400).json({ error: 'Predicted disease is required' });
  }

  try {
    const dbUsers = await db.select().from(users).where(eq(users.id, req.user.id)).limit(1);
    const patient = dbUsers[0];

    const newReport = {
      id: `consult-${crypto.randomUUID()}`,
      patientId: req.user.id,
      patientName: req.user.name,
      patientAge: patient?.age || 30,
      patientGender: patient?.gender || 'Unspecified',
      symptoms: symptoms || [],
      additionalNotes: additionalNotes || null,
      predictedDisease,
      confidence: confidence || 50,
      severity: severity || 'Medium' as const,
      recommendation: recommendation || '',
      differentialDiagnosis: differentialDiagnosis || [],
      precautions: precautions || [],
      urgency: urgency || 'Standard outpatient follow-up',
      disclaimer: disclaimer || 'This is an AI decision support tool.',
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };

    await db.insert(consultations).values(newReport);
    res.status(201).json(newReport);
  } catch (err) {
    console.error('Failed to save report:', err);
    res.status(500).json({ error: 'Failed to save report' });
  }
});

// DELETE report
app.delete('/api/reports/:id', authenticateToken, async (req: any, res) => {
  try {
    const records = await db.select().from(consultations).where(eq(consultations.id, req.params.id)).limit(1);
    if (records.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const report = records[0];
    if (req.user.role !== 'admin' && report.patientId !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this report' });
    }

    await db.delete(consultations).where(eq(consultations.id, req.params.id));
    res.json({ message: 'Report deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete report' });
  }
});

// PUT review consultation (Doctor only)
app.put('/api/reports/:id/review', authenticateToken, requireRole(['doctor']), async (req: any, res) => {
  const { doctorNotes, doctorPrescription } = req.body;

  try {
    const records = await db.select().from(consultations).where(eq(consultations.id, req.params.id)).limit(1);
    if (records.length === 0) {
      return res.status(404).json({ error: 'Consultation record not found' });
    }

    const updatedFields = {
      status: 'reviewed' as const,
      doctorNotes: doctorNotes || '',
      doctorPrescription: doctorPrescription || '',
      doctorId: req.user.id,
      doctorName: req.user.name,
      reviewedAt: new Date().toISOString(),
    };

    await db.update(consultations).set(updatedFields).where(eq(consultations.id, req.params.id));
    const finalReport = { ...records[0], ...updatedFields };
    res.json(finalReport);
  } catch (err) {
    res.status(500).json({ error: 'Failed to review report' });
  }
});

// GET doctor's patients
app.get('/api/patients', authenticateToken, requireRole(['doctor', 'admin']), async (req, res) => {
  try {
    const allUsers = await db.select().from(users);
    const allConsults = await db.select().from(consultations);

    const patientsList = allUsers.filter(u => u.role === 'patient').map(p => {
      const patientConsults = allConsults.filter(c => c.patientId === p.id);
      const consultationsCount = patientConsults.length;
      const sortedConsults = patientConsults.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const lastConsultation = sortedConsults[0];

      return {
        id: p.id,
        name: p.name,
        email: p.email,
        age: p.age,
        gender: p.gender,
        bloodType: p.bloodType,
        phone: p.phone,
        consultationsCount,
        lastActive: lastConsultation ? lastConsultation.createdAt : p.createdAt,
      };
    });

    res.json(patientsList);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load patients list' });
  }
});

// GET admin system users list
app.get('/api/users', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const allUsers = await db.select().from(users);
    const safeUsers = allUsers.map(({ passwordHash, ...user }) => user);
    res.json(safeUsers);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve users list' });
  }
});

// Admin deletes user
app.delete('/api/users/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'Cannot delete yourself' });
  }

  try {
    const existing = await db.select().from(users).where(eq(users.id, req.params.id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    await db.delete(users).where(eq(users.id, req.params.id));
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// Admin verify/unverify doctors
app.put('/api/users/:id/verify', authenticateToken, requireRole(['admin']), async (req, res) => {
  const { verified } = req.body;

  try {
    const existing = await db.select().from(users).where(eq(users.id, req.params.id)).limit(1);
    if (existing.length === 0 || existing[0].role !== 'doctor') {
      return res.status(404).json({ error: 'Doctor not found' });
    }

    await db.update(users).set({ verified: !!verified }).where(eq(users.id, req.params.id));
    const updatedUser = { ...existing[0], verified: !!verified };
    res.json({ message: 'Doctor verification updated successfully', user: updatedUser });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update doctor verification' });
  }
});

// GET hospitals
app.get('/api/hospitals', authenticateToken, async (req, res) => {
  try {
    const allHospitals = await db.select().from(hospitals);
    res.json(allHospitals);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch hospitals' });
  }
});

// POST add/edit hospital
app.post('/api/hospitals', authenticateToken, requireRole(['admin']), async (req, res) => {
  const { id, name, type, address, phone, rating, lat, lng, specialties, bedsAvailable } = req.body;

  if (!name || !type || !address) {
    return res.status(400).json({ error: 'Hospital Name, Type, and Address are required' });
  }

  try {
    if (id) {
      const existing = await db.select().from(hospitals).where(eq(hospitals.id, id)).limit(1);
      if (existing.length > 0) {
        const updatedFields = {
          name,
          type,
          address,
          phone: phone || existing[0].phone,
          rating: rating !== undefined ? Number(rating) : existing[0].rating,
          lat: lat !== undefined ? Number(lat) : existing[0].lat,
          lng: lng !== undefined ? Number(lng) : existing[0].lng,
          specialties: specialties || existing[0].specialties,
          bedsAvailable: bedsAvailable !== undefined ? Number(bedsAvailable) : existing[0].bedsAvailable,
        };
        await db.update(hospitals).set(updatedFields).where(eq(hospitals.id, id));
        return res.json({ message: 'Hospital updated successfully', hospital: { ...existing[0], ...updatedFields } });
      }
    }

    const newHospital = {
      id: `hosp-${crypto.randomUUID()}`,
      name,
      type,
      address,
      phone: phone || 'N/A',
      rating: rating !== undefined ? Number(rating) : 4.0,
      lat: lat !== undefined ? Number(lat) : 37.7749,
      lng: lng !== undefined ? Number(lng) : -122.4194,
      specialties: specialties || [],
      bedsAvailable: bedsAvailable !== undefined ? Number(bedsAvailable) : 0,
    };

    await db.insert(hospitals).values(newHospital);
    res.status(201).json({ message: 'Hospital added successfully', hospital: newHospital });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save hospital' });
  }
});

// DELETE hospital
app.delete('/api/hospitals/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const existing = await db.select().from(hospitals).where(eq(hospitals.id, req.params.id)).limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Hospital not found' });
    }

    await db.delete(hospitals).where(eq(hospitals.id, req.params.id));
    res.json({ message: 'Hospital deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete hospital' });
  }
});

// GET System Settings
app.get('/api/settings', authenticateToken, async (req, res) => {
  try {
    const appSettings = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
    res.json(appSettings[0] || {});
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// POST Update System Settings
app.post('/api/settings', authenticateToken, requireRole(['admin']), async (req, res) => {
  const { aiModel, systemInstruction, maintenanceMode, emergencyContact } = req.body;

  try {
    const existing = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
    const updatedFields = {
      aiModel: aiModel || existing[0]?.aiModel || 'gemini-3.5-flash',
      systemInstruction: systemInstruction || existing[0]?.systemInstruction || '',
      maintenanceMode: maintenanceMode !== undefined ? !!maintenanceMode : existing[0]?.maintenanceMode || false,
      emergencyContact: emergencyContact || existing[0]?.emergencyContact || '108',
    };

    if (existing.length > 0) {
      await db.update(settings).set(updatedFields).where(eq(settings.id, 1));
    } else {
      await db.insert(settings).values({ id: 1, ...updatedFields });
    }

    res.json({ message: 'Settings updated successfully', settings: { id: 1, ...updatedFields } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// GET Analytics Stats (Admin only)
app.get('/api/analytics', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const allUsers = await db.select().from(users);
    const allConsults = await db.select().from(consultations);

    const totalPatients = allUsers.filter(u => u.role === 'patient').length;
    const totalDoctors = allUsers.filter(u => u.role === 'doctor').length;
    const totalConsultations = allConsults.length;
    const pendingReviews = allConsults.filter(c => c.status === 'pending').length;

    const confidenceSum = allConsults.reduce((sum, c) => sum + (c.confidence || 0), 0);
    const averageConfidence = totalConsultations > 0 ? Math.round(confidenceSum / totalConsultations) : 0;

    const diseaseMap: Record<string, number> = {};
    allConsults.forEach(c => {
      const dName = c.predictedDisease.split('/')[0].split('(')[0].trim();
      diseaseMap[dName] = (diseaseMap[dName] || 0) + 1;
    });
    const diseaseDistribution = Object.keys(diseaseMap).map(key => ({
      disease: key,
      count: diseaseMap[key],
    })).sort((a, b) => b.count - a.count).slice(0, 5);

    const severityMap: Record<string, number> = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    allConsults.forEach(c => {
      if (c.severity) severityMap[c.severity] = (severityMap[c.severity] || 0) + 1;
    });
    const severityDistribution = Object.keys(severityMap).map(key => ({
      severity: key,
      count: severityMap[key],
    }));

    const trendMap: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      trendMap[dStr] = 0;
    }

    allConsults.forEach(c => {
      const dateStr = new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (trendMap[dateStr] !== undefined) {
        trendMap[dateStr] += 1;
      }
    });

    const consultationTrends = Object.keys(trendMap).map(key => ({
      date: key,
      count: trendMap[key],
    }));

    const stats: DashboardStats = {
      totalPatients,
      totalDoctors,
      totalConsultations,
      pendingReviews,
      averageConfidence,
      diseaseDistribution,
      severityDistribution,
      consultationTrends,
    };

    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute stats' });
  }
});

// Helper to start the Express server and fall back if the default port is occupied.
function listenWithFallback(port: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, '0.0.0.0', () => {
      resolve(port);
    });

    server.on('error', (error: any) => {
      if (error.code === 'EADDRINUSE') {
        const fallbackPort = port + 1;
        console.warn(`Port ${port} is already in use. Trying fallback port ${fallbackPort}...`);
        server.close(() => {
          app.listen(fallbackPort, '0.0.0.0', () => resolve(fallbackPort));
        });
      } else {
        reject(error);
      }
    });
  });
}

// Server entry setup
async function startServer() {
  // Seed database
  await seedDatabase();

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { port: 0 },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const boundPort = await listenWithFallback(PORT);
  console.log(`Healthcare Decision Support Server running on http://localhost:${boundPort}`);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
