import React, { useState, useEffect } from 'react';
import { 
  HeartPulse, Activity, User as UserIcon, Calendar, Building2, Sparkles, 
  ShieldCheck, AlertCircle, MapPin, Compass, Phone, Clock, ArrowRight, 
  Lock, Mail, FileText, CheckCircle, Settings, HelpCircle, Info, PhoneCall,
  ChevronRight, RefreshCw, Star, ShieldAlert, Key, ClipboardList
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { User, Consultation, Hospital, SystemSettings, DashboardStats } from './types';
import Navbar from './components/Navbar';
import SymptomChecker from './components/SymptomChecker';
import HospitalFinder from './components/HospitalFinder';
import PatientHistory from './components/PatientHistory';
import DoctorPortal from './components/DoctorPortal';
import AdminPortal from './components/AdminPortal';

export default function App() {
  // Navigation & Authentication states
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('health_token'));
  const [currentView, setCurrentView] = useState<string>('landing');
  const [isInitializing, setIsInitializing] = useState(true);

  // App Data states
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [systemSettings, setSystemSettings] = useState<SystemSettings | null>(null);
  const [adminStats, setAdminStats] = useState<DashboardStats | null>(null);
  const [adminUsers, setAdminUsers] = useState<User[]>([]);

  // Auth Forms state
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authRole, setAuthRole] = useState<'patient' | 'doctor'>('patient');
  const [authAge, setAuthAge] = useState('');
  const [authGender, setAuthGender] = useState('Male');
  const [authBloodType, setAuthBloodType] = useState('O+');
  const [authPhone, setAuthPhone] = useState('');
  const [authSpecialty, setAuthSpecialty] = useState('General Medicine');
  const [authHospital, setAuthHospital] = useState('City General Hospital');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Profile Edit State
  const [profileName, setProfileName] = useState('');
  const [profileAge, setProfileAge] = useState('');
  const [profileGender, setProfileGender] = useState('');
  const [profileBlood, setProfileBlood] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileSpecialty, setProfileSpecialty] = useState('');
  const [profileHospital, setProfileHospital] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // API Client helper
  const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
    const currentToken = localStorage.getItem('health_token');
    const headers = {
      'Content-Type': 'application/json',
      ...(currentToken ? { 'Authorization': `Bearer ${currentToken}` } : {}),
      ...options.headers,
    };
    const res = await fetch(endpoint, { ...options, headers });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Server HTTP Error ${res.status}`);
    }
    return res.json();
  };

  // Check auth and initial boot fetch
  useEffect(() => {
    const initializeApp = async () => {
      try {
        const storedToken = localStorage.getItem('health_token');
        if (storedToken) {
          const profile = await apiFetch('/api/profile');
          setUser(profile);
          setCurrentView('dashboard');
        } else {
          setCurrentView('landing');
        }
      } catch (e) {
        console.error('Session restore failed:', e);
        localStorage.removeItem('health_token');
        setToken(null);
        setUser(null);
        setCurrentView('landing');
      } finally {
        setIsInitializing(false);
      }
    };

    initializeApp();
  }, [token]);

  // Fetch core role-based data on view shifts
  useEffect(() => {
    if (!user) return;

    const fetchRoleData = async () => {
      try {
        // All roles can fetch hospitals & settings
        const loadedHospitals = await apiFetch('/api/hospitals');
        setHospitals(loadedHospitals);

        const settings = await apiFetch('/api/settings');
        setSystemSettings(settings);

        if (user.role === 'patient') {
          const reports = await apiFetch('/api/reports');
          setConsultations(reports);
        } else if (user.role === 'doctor') {
          const allConsults = await apiFetch('/api/reports');
          setConsultations(allConsults);
          const roster = await apiFetch('/api/patients');
          setPatients(roster);
        } else if (user.role === 'admin') {
          const usersList = await apiFetch('/api/users');
          setAdminUsers(usersList);
          const analytics = await apiFetch('/api/analytics');
          setAdminStats(analytics);
        }
      } catch (err) {
        console.error('Failed to load system records:', err);
      }
    };

    fetchRoleData();
  }, [user, currentView]);

  // Auth Handlers
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const data = await apiFetch('/api/login', {
        method: 'POST',
        body: JSON.stringify({ email: authEmail, password: authPassword }),
      });
      localStorage.setItem('health_token', data.token);
      setToken(data.token);
      setUser(data.user);
      setAuthPassword('');
      setCurrentView('dashboard');
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    try {
      const payload = {
        email: authEmail,
        password: authPassword,
        name: authName,
        role: authRole,
        age: authRole === 'patient' ? authAge : undefined,
        gender: authRole === 'patient' ? authGender : undefined,
        bloodType: authRole === 'patient' ? authBloodType : undefined,
        phone: authPhone,
        specialty: authRole === 'doctor' ? authSpecialty : undefined,
        hospital: authRole === 'doctor' ? authHospital : undefined,
      };

      const data = await apiFetch('/api/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      localStorage.setItem('health_token', data.token);
      setToken(data.token);
      setUser(data.user);
      setAuthPassword('');
      setAuthName('');
      setAuthAge('');
      setCurrentView('dashboard');
    } catch (err: any) {
      setAuthError(err.message || 'Registration failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('health_token');
    setToken(null);
    setUser(null);
    setConsultations([]);
    setPatients([]);
    setCurrentView('landing');
  };

  // Predict symptom AI
  const handlePredictSymptom = async (symptomsList: string[], notes: string) => {
    return apiFetch('/api/predict', {
      method: 'POST',
      body: JSON.stringify({
        symptoms: symptomsList,
        age: user?.age,
        gender: user?.gender,
        additionalNotes: notes
      })
    });
  };

  // Save report
  const handleSaveReport = async (reportPayload: any) => {
    const saved = await apiFetch('/api/reports', {
      method: 'POST',
      body: JSON.stringify(reportPayload)
    });
    setConsultations([saved, ...consultations]);
  };

  // Delete report
  const handleDeleteReport = async (id: string) => {
    await apiFetch(`/api/reports/${id}`, { method: 'DELETE' });
    setConsultations(consultations.filter(c => c.id !== id));
  };

  // Doctor review
  const handleReviewConsultation = async (id: string, notes: string, prescription: string) => {
    const updated = await apiFetch(`/api/reports/${id}/review`, {
      method: 'PUT',
      body: JSON.stringify({ doctorNotes: notes, doctorPrescription: prescription })
    });
    setConsultations(consultations.map(c => c.id === id ? updated : c));
  };

  // Admin Actions
  const handleDeleteUser = async (id: string) => {
    await apiFetch(`/api/users/${id}`, { method: 'DELETE' });
    setAdminUsers(adminUsers.filter(u => u.id !== id));
  };

  const handleVerifyDoctor = async (id: string, verified: boolean) => {
    const data = await apiFetch(`/api/users/${id}/verify`, {
      method: 'PUT',
      body: JSON.stringify({ verified })
    });
    setAdminUsers(adminUsers.map(u => u.id === id ? { ...u, verified } : u));
  };

  const handleSaveHospital = async (hospPayload: any) => {
    const data = await apiFetch('/api/hospitals', {
      method: 'POST',
      body: JSON.stringify(hospPayload)
    });
    const loadedHospitals = await apiFetch('/api/hospitals');
    setHospitals(loadedHospitals);
  };

  const handleDeleteHospital = async (id: string) => {
    await apiFetch(`/api/hospitals/${id}`, { method: 'DELETE' });
    setHospitals(hospitals.filter(h => h.id !== id));
  };

  const handleSaveSettings = async (settingsPayload: any) => {
    const data = await apiFetch('/api/settings', {
      method: 'POST',
      body: JSON.stringify(settingsPayload)
    });
    setSystemSettings(data.settings);
  };

  const handleRefreshStats = async () => {
    const analytics = await apiFetch('/api/analytics');
    setAdminStats(analytics);
  };

  // Update profile
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSuccess(false);
    try {
      const payload = {
        name: profileName,
        age: profileAge ? Number(profileAge) : undefined,
        gender: profileGender,
        bloodType: profileBlood,
        phone: profilePhone,
        specialty: profileSpecialty,
        hospital: profileHospital,
      };
      const updatedUser = await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      setUser(updatedUser);
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setProfileSaving(false);
    }
  };

  // Sync profile editing fields when user profile loads
  useEffect(() => {
    if (user) {
      setProfileName(user.name || '');
      setProfileAge(user.age?.toString() || '');
      setProfileGender(user.gender || 'Male');
      setProfileBlood(user.bloodType || 'O+');
      setProfilePhone(user.phone || '');
      setProfileSpecialty(user.specialty || '');
      setProfileHospital(user.hospital || '');
    }
  }, [user]);

  // Loading Screen
  if (isInitializing) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-50 gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-lg animate-bounce">
          <HeartPulse className="h-7 w-7 animate-pulse" />
        </div>
        <div className="text-center space-y-1">
          <h2 className="font-display font-bold text-slate-900 text-base">Aegis Decision Systems</h2>
          <p className="text-xs text-slate-400 font-mono">Securing credentials & launching medical core...</p>
        </div>
      </div>
    );
  }

  // Check Maintenance Mode
  if (systemSettings?.maintenanceMode && user?.role !== 'admin') {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-50 p-6 text-center space-y-4">
        <div className="h-14 w-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 shadow-sm animate-pulse">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <div className="max-w-md space-y-2">
          <h1 className="font-display text-2xl font-black text-slate-900">System Standby / Calibration Mode</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Aegis Clinical Diagnostics is undergoing scheduled pipeline calibration. All predictive diagnostics are paused to ensure precision limits conform to ISO audits.
          </p>
          <div className="bg-slate-100 rounded-lg p-3 border border-slate-200 mt-4 text-xs">
            Emergency Dispatch contact line: <strong className="text-rose-600">{systemSettings.emergencyContact}</strong>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafbfc]">
      
      {/* Top Navbar */}
      <Navbar 
        user={user} 
        onLogout={handleLogout} 
        onNavigate={setCurrentView} 
        currentView={currentView} 
      />

      {/* Main Container */}
      <main className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          
          {/* LANDING PAGE SCREEN */}
          {currentView === 'landing' && (
            <motion.div
              key="landing"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col"
              id="landing-screen"
            >
              {/* Hero */}
              <section className="relative px-6 lg:px-8 py-20 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 text-white overflow-hidden flex-1 flex flex-col justify-center">
                {/* Visual grid backdrop */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-35" />
                
                <div className="relative mx-auto max-w-5xl text-center space-y-8 z-10 my-auto">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono tracking-wider uppercase text-sky-400">
                    <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                    AI-powered clinical support node
                  </div>

                  <h1 className="font-display font-black text-4xl sm:text-6xl tracking-tight leading-[1.1] max-w-4xl mx-auto">
                    Aegis Clinical Decision Support Systems
                  </h1>

                  <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
                    A professional-grade diagnostic assistant utilizing Gemini LLMs. Search symptoms, evaluate clinical indicators, and discover local pharmacies and clinic bed counts.
                  </p>

                  <div className="flex flex-wrap justify-center gap-4 pt-4">
                    {user ? (
                      <button
                        onClick={() => setCurrentView('dashboard')}
                        className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm px-6 py-3 rounded-xl transition-all shadow-lg shadow-sky-600/25 cursor-pointer flex items-center gap-1.5"
                      >
                        Launch My Medical Dashboard
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => setCurrentView('register')}
                          className="bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm px-6 py-3 rounded-xl transition-all shadow-lg shadow-sky-600/25 cursor-pointer flex items-center gap-1.5"
                        >
                          Register Patient Account
                          <ArrowRight className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setCurrentView('login')}
                          className="bg-white/10 hover:bg-white/15 border border-white/10 text-white font-bold text-sm px-6 py-3 rounded-xl transition-all cursor-pointer"
                        >
                          Sign In
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </section>

              {/* Education Disclaimer Section */}
              <section className="bg-slate-50 py-16 px-6 border-t border-slate-200/80">
                <div className="max-w-4xl mx-auto text-center space-y-4">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
                    <AlertCircle className="h-5.5 w-5.5" />
                  </div>
                  <h3 className="font-display font-bold text-slate-900 text-lg">Platform Intended Purpose Statement</h3>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-2xl mx-auto">
                    Aegis Decision Support is created exclusively for patient health literacy, clinical case triage assistance, and educational auditing. It provides mathematical disease likelihood and differential matrices. It does <strong className="text-slate-700">not generate legally binding medical diagnostics, treatment approvals, or drug prescriptions</strong>, which must be performed by certified, board-licensed physical health practitioners.
                  </p>
                </div>
              </section>
            </motion.div>
          )}

          {/* LOGIN SCREEN */}
          {currentView === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="flex-1 flex items-center justify-center py-16 px-4"
              id="login-screen"
            >
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl w-full max-w-md space-y-6">
                <div className="text-center space-y-2">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <Lock className="h-5 w-5" />
                  </div>
                  <h2 className="font-display font-bold text-slate-900 text-xl sm:text-2xl tracking-tight">Access My Aegis Portal</h2>
                  <p className="text-xs text-slate-500">Sign in securely using your registered clinician or patient credentials.</p>
                </div>

                {authError && (
                  <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-2 text-xs text-rose-700 leading-normal">
                    <AlertCircle className="h-4.5 w-4.5 text-rose-600 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block">Registered Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="e.g. jane@health.org"
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                        id="login-email-input"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase block">Secure Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="password" required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                        id="login-password-input"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-sky-600/10 cursor-pointer flex items-center justify-center gap-1.5"
                    id="login-submit-btn"
                  >
                    {authLoading ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-white" />
                    ) : (
                      'Secure Connection'
                    )}
                  </button>
                </form>

                {/* Preseeded helper panel */}
                <div className="bg-slate-50 border border-slate-150 p-3 rounded-xl space-y-1.5 text-[11px] text-slate-600">
                  <div className="font-bold text-slate-800 uppercase text-[9px] tracking-wider block">Preseeded Demo Credentials</div>
                  <div>🧑‍⚕️ Clinician: <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">doctor@health.org</code> / <code className="font-mono">password123</code></div>
                  <div>🩺 Patient: <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">patient@health.org</code> / <code className="font-mono">password123</code></div>
                  <div>💻 System Admin: <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">admin@health.org</code> / <code className="font-mono">password123</code></div>
                </div>

                <div className="text-center text-[11px] text-slate-400 border-t border-slate-100 pt-4">
                  New to Aegis?{' '}
                  <button onClick={() => setCurrentView('register')} className="text-sky-600 hover:underline font-semibold cursor-pointer">
                    Register permanent card here
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* REGISTER SCREEN */}
          {currentView === 'register' && (
            <motion.div
              key="register"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="flex-1 flex items-center justify-center py-16 px-4"
              id="register-screen"
            >
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl w-full max-w-lg space-y-6">
                <div className="text-center space-y-2">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <h2 className="font-display font-bold text-slate-900 text-xl sm:text-2xl tracking-tight">Register Medical ID</h2>
                  <p className="text-xs text-slate-500">Create a secure client/doctor database record for personalized care tracking.</p>
                </div>

                {authError && (
                  <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-2 text-xs text-rose-700 leading-normal">
                    <AlertCircle className="h-4.5 w-4.5 text-rose-600 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                {/* Role Switcher */}
                <div className="flex bg-slate-100 rounded-xl p-1 text-xs shrink-0 font-semibold">
                  <button
                    onClick={() => setAuthRole('patient')}
                    className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
                      authRole === 'patient' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Patient Account
                  </button>
                  <button
                    onClick={() => setAuthRole('doctor')}
                    className={`flex-1 py-2 rounded-lg transition-all cursor-pointer ${
                      authRole === 'doctor' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Medical Practitioner
                  </button>
                </div>

                <form onSubmit={handleRegister} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Full Legal Name</label>
                      <input
                        type="text" required value={authName} onChange={(e) => setAuthName(e.target.value)}
                        placeholder="e.g. Jane Doe"
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                        id="register-name-input"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Email Address</label>
                      <input
                        type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="e.g. jane@health.org"
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                        id="register-email-input"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Secure Password</label>
                      <input
                        type="password" required value={authPassword} onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                        id="register-password-input"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Phone contact</label>
                      <input
                        type="text" required value={authPhone} onChange={(e) => setAuthPhone(e.target.value)}
                        placeholder="e.g. 555-0199"
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                        id="register-phone-input"
                      />
                    </div>
                  </div>

                  {/* Patient Specific Fields */}
                  {authRole === 'patient' && (
                    <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">Age</label>
                        <input
                          type="number" required value={authAge} onChange={(e) => setAuthAge(e.target.value)}
                          placeholder="e.g. 28" min="1" max="120"
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">Gender</label>
                        <select
                          value={authGender} onChange={(e) => setAuthGender(e.target.value)}
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                        >
                          <option>Male</option>
                          <option>Female</option>
                          <option>Other</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">Blood Type</label>
                        <select
                          value={authBloodType} onChange={(e) => setAuthBloodType(e.target.value)}
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800 font-bold"
                        >
                          <option>O+</option>
                          <option>O-</option>
                          <option>A+</option>
                          <option>A-</option>
                          <option>B+</option>
                          <option>B-</option>
                          <option>AB+</option>
                          <option>AB-</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Doctor Specific Fields */}
                  {authRole === 'doctor' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">Primary Specialty</label>
                        <input
                          type="text" required value={authSpecialty} onChange={(e) => setAuthSpecialty(e.target.value)}
                          placeholder="e.g. General Medicine, Cardiology"
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase block">Affiliated Hospital</label>
                        <input
                          type="text" required value={authHospital} onChange={(e) => setAuthHospital(e.target.value)}
                          placeholder="e.g. City General Hospital"
                          className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-sky-600/10 cursor-pointer flex items-center justify-center gap-1.5"
                    id="register-submit-btn"
                  >
                    {authLoading ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-white" />
                    ) : (
                      'Generate Secure Medical ID'
                    )}
                  </button>
                </form>

                <div className="text-center text-[11px] text-slate-400 border-t border-slate-100 pt-4">
                  Already have an Aegis card?{' '}
                  <button onClick={() => setCurrentView('login')} className="text-sky-600 hover:underline font-semibold cursor-pointer">
                    Sign In instead
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* DASHBOARD ROUTER VIEW */}
          {currentView === 'dashboard' && user && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex-1"
            >
              {/* PATIENT PROFILE DASHBOARD */}
              {user.role === 'patient' && (
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                  {/* Greeting Row */}
                  <div className="bg-slate-900 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 shadow-xl shadow-slate-950/15">
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20" />
                    
                    <div className="relative z-10 space-y-1.5">
                      <span className="text-[10px] font-bold font-mono text-sky-400 uppercase tracking-widest block">Patient Clinical Overview</span>
                      <h1 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">Welcome back, {user.name}</h1>
                      <p className="text-slate-400 text-xs">Secure ID: {user.id.slice(0, 10).toUpperCase()}</p>
                    </div>

                    <div className="relative z-10 flex gap-2 shrink-0 self-stretch sm:self-auto">
                      <button
                        onClick={() => setCurrentView('symptom-checker')}
                        className="flex-1 sm:flex-auto bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-md shadow-sky-600/10 cursor-pointer flex items-center justify-center gap-1.5"
                        id="dash-symptom-btn"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Run Symptom Check
                      </button>
                      <button
                        onClick={() => setCurrentView('hospital-finder')}
                        className="flex-1 sm:flex-auto bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Locate Bed Counts
                      </button>
                    </div>
                  </div>

                  {/* Body grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    
                    {/* Left Panel: Clinical ID Card & stats */}
                    <div className="lg:col-span-4 space-y-6">
                      
                      {/* Clinical Card Details */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 text-left">
                        <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                          <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                            <UserIcon className="h-4.5 w-4.5 text-sky-500" />
                            Personal Medical ID Card
                          </h3>
                          <button 
                            onClick={() => setCurrentView('profile')}
                            className="text-sky-600 hover:underline text-[11px] font-bold cursor-pointer"
                          >
                            Edit details
                          </button>
                        </div>

                        <div className="space-y-3.5 text-xs">
                          <div className="flex justify-between items-center py-1 border-b border-slate-50">
                            <span className="text-slate-400 font-medium">Age Group</span>
                            <span className="font-bold text-slate-800">{user.age ? `${user.age} Years` : 'Not specified'}</span>
                          </div>
                          <div className="flex justify-between items-center py-1 border-b border-slate-50">
                            <span className="text-slate-400 font-medium">Bio Gender</span>
                            <span className="font-bold text-slate-800">{user.gender || 'Not specified'}</span>
                          </div>
                          <div className="flex justify-between items-center py-1 border-b border-slate-50">
                            <span className="text-slate-400 font-medium">Blood Type</span>
                            <span className="inline-flex items-center rounded bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-100">{user.bloodType || 'Not specified'}</span>
                          </div>
                          <div className="flex justify-between items-center py-1 border-b border-slate-50">
                            <span className="text-slate-400 font-medium">Phone contact</span>
                            <span className="font-bold text-slate-800">{user.phone || 'Not specified'}</span>
                          </div>
                          <div className="flex justify-between items-center py-1">
                            <span className="text-slate-400 font-medium">Active Logs</span>
                            <span className="font-bold text-slate-800">{consultations.length} audits saved</span>
                          </div>
                        </div>
                      </div>

                      {/* Rapid diagnostic guidelines checklist */}
                      <div className="bg-gradient-to-r from-sky-500 to-indigo-600 rounded-2xl p-5 text-white space-y-3 text-left">
                        <h4 className="font-display font-bold text-sm flex items-center gap-1.5">
                          <ShieldCheck className="h-4.5 w-4.5 text-sky-200" />
                          Emergency Protocols
                        </h4>
                        <p className="text-[11px] text-sky-100/90 leading-relaxed">
                          If you have serious indicators like sudden chest constriction, severe breath exhaustion, facial asymmetry, or active arterial bleeding, ignore AI diagnostic tools and immediately dial emergency help.
                        </p>
                        <div className="bg-white/10 rounded-xl p-2.5 border border-white/10 text-center font-mono font-bold text-sm tracking-wide">
                          Emergency Contact Line: {systemSettings?.emergencyContact || '108'}
                        </div>
                      </div>
                    </div>

                    {/* Right Panel: consultation logs shortcuts */}
                    <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                      <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                        <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                          <ClipboardList className="h-4.5 w-4.5 text-sky-500" />
                          Recent Consultation Log Entries
                        </h3>
                        
                        <button 
                          onClick={() => setCurrentView('reports')}
                          className="text-sky-600 hover:underline text-xs font-bold cursor-pointer"
                        >
                          View complete logs
                        </button>
                      </div>

                      <div className="space-y-4">
                        {consultations.slice(0, 3).map((c) => (
                          <div 
                            key={c.id} 
                            onClick={() => setCurrentView('reports')}
                            className="p-3.5 border border-slate-200 hover:border-slate-300 rounded-xl bg-slate-50/20 text-left cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center gap-2 text-[10px] mb-1 text-slate-400 font-mono">
                                <span>Ref: #{c.id.slice(0, 8).toUpperCase()}</span>
                                <span className="h-1 w-1 bg-slate-300 rounded-full"></span>
                                <span>{new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</span>
                              </div>
                              <h4 className="font-display font-bold text-slate-900 text-sm leading-tight">{c.predictedDisease}</h4>
                              <p className="text-xs text-slate-500 mt-1 line-clamp-1">Symptoms evaluation: {c.symptoms.join(', ')}</p>
                            </div>

                            <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto text-xs">
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider font-mono ${
                                c.status === 'reviewed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
                              }`}>
                                {c.status}
                              </span>
                              <span className="text-sky-600 font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-1 text-[11px]">
                                Inspect log <ChevronRight className="h-3.5 w-3.5" />
                              </span>
                            </div>
                          </div>
                        ))}

                        {consultations.length === 0 && (
                          <div className="text-center py-16 text-slate-400 text-sm">
                            No health diagnostics entries have been created. Run a symptom check to populate your clinical logs history.
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              )}

              {/* CLINICIAN / DOCTOR PORTAL */}
              {user.role === 'doctor' && (
                <DoctorPortal 
                  consultations={consultations} 
                  patients={patients} 
                  onReviewConsultation={handleReviewConsultation} 
                />
              )}

              {/* ADMINISTRATIVE PORTAL */}
              {user.role === 'admin' && (
                <AdminPortal 
                  users={adminUsers} 
                  hospitals={hospitals} 
                  settings={systemSettings || { aiModel: 'gemini-3.5-flash', systemInstruction: '', maintenanceMode: false, emergencyContact: '108' }} 
                  stats={adminStats} 
                  onDeleteUser={handleDeleteUser} 
                  onVerifyDoctor={handleVerifyDoctor} 
                  onSaveHospital={handleSaveHospital} 
                  onDeleteHospital={handleDeleteHospital} 
                  onSaveSettings={handleSaveSettings} 
                  onTriggerRefreshStats={handleRefreshStats} 
                />
              )}

            </motion.div>
          )}

          {/* VIEW: SYMPTOM CHECKER */}
          {currentView === 'symptom-checker' && user?.role === 'patient' && (
            <motion.div
              key="symptom-checker"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1"
            >
              <SymptomChecker 
                onPredict={handlePredictSymptom} 
                onSaveReport={handleSaveReport} 
                onNavigateToHospitals={() => setCurrentView('hospital-finder')} 
                userAge={user.age} 
                userGender={user.gender} 
              />
            </motion.div>
          )}

          {/* VIEW: HOSPITAL FINDER */}
          {currentView === 'hospital-finder' && (
            <motion.div
              key="hospital-finder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1"
            >
              <HospitalFinder hospitals={hospitals} />
            </motion.div>
          )}

          {/* VIEW: REPORTS HISTORIC LOGS */}
          {currentView === 'reports' && user && (
            <motion.div
              key="reports"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1"
            >
              <PatientHistory reports={consultations} onDeleteReport={handleDeleteReport} />
            </motion.div>
          )}

          {/* VIEW: EDIT PROFILE */}
          {currentView === 'profile' && user && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex items-center justify-center py-10 px-4"
              id="profile-view-panel"
            >
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xl w-full max-w-xl space-y-6">
                <div className="border-b border-slate-100 pb-3.5">
                  <h2 className="font-display font-extrabold text-slate-900 text-lg sm:text-xl">
                    Edit Personal Clinical Card
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">Maintain precise biological parameters to ensure optimal AI predictions.</p>
                </div>

                {profileSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex gap-2 text-xs text-emerald-800">
                    <CheckCircle className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                    <span>Clinical card successfully synchronized with server records!</span>
                  </div>
                )}

                <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs text-left">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Full Registered Name</label>
                      <input 
                        type="text" required value={profileName} onChange={(e) => setProfileName(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Biological Contact line</label>
                      <input 
                        type="text" value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                      />
                    </div>

                    {user.role === 'patient' && (
                      <>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block">Age Group Years</label>
                          <input 
                            type="number" value={profileAge} onChange={(e) => setProfileAge(e.target.value)}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block">Bio Gender</label>
                          <select 
                            value={profileGender} onChange={(e) => setProfileGender(e.target.value)}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800 font-semibold"
                          >
                            <option>Male</option>
                            <option>Female</option>
                            <option>Other</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block">Blood Antigen Type</label>
                          <select 
                            value={profileBlood} onChange={(e) => setProfileBlood(e.target.value)}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800 font-extrabold"
                          >
                            <option>O+</option>
                            <option>O-</option>
                            <option>A+</option>
                            <option>A-</option>
                            <option>B+</option>
                            <option>B-</option>
                            <option>AB+</option>
                            <option>AB-</option>
                          </select>
                        </div>
                      </>
                    )}

                    {user.role === 'doctor' && (
                      <>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block">Primary Specialty</label>
                          <input 
                            type="text" value={profileSpecialty} onChange={(e) => setProfileSpecialty(e.target.value)}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase block">Hospital Affiliation</label>
                          <input 
                            type="text" value={profileHospital} onChange={(e) => setProfileHospital(e.target.value)}
                            className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 text-slate-800"
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setCurrentView('dashboard')}
                      className="flex-1 py-2.5 border border-slate-200 rounded-xl text-slate-600 font-bold hover:bg-slate-50 transition-colors cursor-pointer text-center"
                    >
                      Return Dashboard
                    </button>
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl transition-all shadow-md shadow-sky-600/10 cursor-pointer text-center"
                      id="profile-save-submit"
                    >
                      {profileSaving ? 'Synchronizing...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}

          {/* VIEW: ABOUT THE SYSTEM */}
          {currentView === 'about' && (
            <motion.div
              key="about"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8 text-left"
              id="about-view-panel"
            >
              <div className="space-y-3">
                <span className="text-[10px] font-bold text-sky-600 font-mono tracking-wider uppercase block">System Architecture SRS & Literature</span>
                <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-950 tracking-tight">
                  About Aegis Decision Support
                </h1>
                <p className="text-slate-500 text-sm leading-relaxed">
                  A comprehensive overview of Aegis mathematical model parameters, abstract, problem statement, objectives, and testing guidelines.
                </p>
              </div>

              {/* Sub sections */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5 shadow-sm">
                  <h3 className="font-display font-bold text-slate-900 text-sm">Abstract & System Objectives</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Aegis serves as an open full-stack digital safety net to improve healthcare literacy, aggregate emergency hospital provider metrics, and match patient symptoms with predictive diagnostic differential matrices. By deploying LLM-backed decision trees, it reduces critical care waiting times and improves triage efficiency.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5 shadow-sm">
                  <h3 className="font-display font-bold text-slate-900 text-sm">Problem Statement</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    With heavy clinical staff deficits, emergency departments experience severe bottlenecking during seasonal viral spikes. Patients frequently lack direct access to emergency bed availability data and often misjudge low-urgency seasonal allergies for acute cardiorespiratory symptoms, leading to unnecessary clinical strain.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5 shadow-sm">
                  <h3 className="font-display font-bold text-slate-900 text-sm">Machine Learning Guidelines</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Aegis is validated using disease classification datasets from Kaggle / UCI repositories. System data is pre-processed, categories encoded, and evaluated across multiple classification algorithms: Random Forest, Decision Tree, Logistic Regression, Naive Bayes, and SVM to maximize accuracy coefficients.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5 shadow-sm">
                  <h3 className="font-display font-bold text-slate-900 text-sm">Non-Functional Security Limits</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Data payloads are signed with local HMAC keys. Passwords are secure hashed using SHA256, protecting against decryption attempts. System directories support complete physical print layouts and responsive grid formatting on mobile devices.
                  </p>
                </div>
              </div>

              {/* Back to Home */}
              <div className="pt-4 text-center">
                <button
                  onClick={() => setCurrentView(user ? 'dashboard' : 'landing')}
                  className="bg-slate-900 hover:bg-slate-950 text-white font-semibold text-xs px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  Return to Landing Screen
                </button>
              </div>
            </motion.div>
          )}

          {/* VIEW: SUPPORT & DIRECTORY CONTACT */}
          {currentView === 'contact' && (
            <motion.div
              key="contact"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8 text-left"
              id="contact-view-panel"
            >
              <div className="space-y-3">
                <span className="text-[10px] font-bold text-sky-600 font-mono tracking-wider uppercase block">Immediate Dispatch & Support</span>
                <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-950 tracking-tight">
                  Support & Clinic Directory
                </h1>
                <p className="text-slate-500 text-sm leading-relaxed">
                  Connect with emergency help, get support with your biological medical card, or request clinic registry validation.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start pt-4">
                
                {/* Left block: Contacts */}
                <div className="md:col-span-5 bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 space-y-5">
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/15">
                    <PhoneCall className="h-4.5 w-4.5" />
                  </div>
                  
                  <div>
                    <h3 className="font-display font-bold text-sm">Emergency Dispatch Hotline</h3>
                    <p className="text-xs text-slate-400 mt-1">If you have serious cardiovascular pressure, chest constriction, or open wounds, immediately call:</p>
                    <div className="text-rose-400 font-mono font-bold text-xl mt-2">
                      {systemSettings?.emergencyContact || '108'}
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-4 text-xs text-slate-400 space-y-2">
                    <p>👨‍💻 Technical Support: <strong className="text-slate-200">support@aegisclinical.org</strong></p>
                    <p>🏥 Clinic Registry: <strong className="text-slate-200">registrar@aegisclinical.org</strong></p>
                  </div>
                </div>

                {/* Right block: Form feedback */}
                <div className="md:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <h3 className="font-display font-bold text-slate-900 text-sm">Submit Clinical Feedback Card</h3>
                  
                  <form onSubmit={(e) => { e.preventDefault(); alert('Feedback successfully received by registrar board!'); }} className="space-y-3.5 text-xs">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Subject Inquiry</label>
                      <input 
                        type="text" required placeholder="e.g. Hospital provider listing update, clinical bug"
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-sky-500 text-slate-800"
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Inquiry Description</label>
                      <textarea 
                        required rows={4} placeholder="Describe your technical inquiry..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-sky-500 text-slate-800 leading-relaxed"
                      />
                    </div>

                    <button 
                      type="submit"
                      className="bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl px-4 py-2 transition-colors cursor-pointer"
                    >
                      Send Message Card
                    </button>
                  </form>
                </div>

              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Trust Footer */}
      <footer className="bg-slate-900 border-t border-slate-800/80 py-8 text-center text-[11px] text-slate-500 leading-normal no-print">
        <div className="max-w-7xl mx-auto px-4 space-y-3">
          <div className="flex justify-center items-center gap-1 text-slate-400 font-display font-semibold text-xs">
            <HeartPulse className="h-4.5 w-4.5 text-sky-500 animate-pulse" />
            Aegis Clinical Systems
          </div>
          <p className="max-w-2xl mx-auto">
            Clinical Decision Support System. Under constant mathematical audit to align with global diagnostic safety limits. All diagnostic records are encrypted on disk.
          </p>
          <div className="flex justify-center gap-4 text-slate-400 font-mono text-[10px] pt-1">
            <span>ISO_9001 COMPLIANT</span>
            <span>•</span>
            <span>SHA_256 SECURED</span>
            <span>•</span>
            <span>MODEL: GEMINI_3.5_FLASH</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
