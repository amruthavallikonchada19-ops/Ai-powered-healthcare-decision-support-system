import React, { useState, useEffect } from 'react';
import { Shield, Users, Activity, Settings, Building2, MapPin, Check, Plus, Trash2, Edit2, AlertTriangle, RefreshCw, BarChart3, Star, ShieldAlert, Key } from 'lucide-react';
import { User, Hospital, SystemSettings, DashboardStats } from '../types';

interface AdminPortalProps {
  users: User[];
  hospitals: Hospital[];
  settings: SystemSettings;
  stats: DashboardStats | null;
  onDeleteUser: (id: string) => Promise<void>;
  onVerifyDoctor: (id: string, verified: boolean) => Promise<void>;
  onSaveHospital: (hospital: any) => Promise<void>;
  onDeleteHospital: (id: string) => Promise<void>;
  onSaveSettings: (settings: any) => Promise<void>;
  onTriggerRefreshStats: () => void;
}

export default function AdminPortal({
  users,
  hospitals,
  settings,
  stats,
  onDeleteUser,
  onVerifyDoctor,
  onSaveHospital,
  onDeleteHospital,
  onSaveSettings,
  onTriggerRefreshStats
}: AdminPortalProps) {
  const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'hospitals' | 'settings'>('analytics');
  
  // Hospital Form state
  const [editingHospital, setEditingHospital] = useState<any | null>(null);
  const [hospitalFormOpen, setHospitalFormOpen] = useState(false);
  const [hName, setHName] = useState('');
  const [hType, setHType] = useState<'Hospital' | 'Clinic' | 'Pharmacy'>('Hospital');
  const [hAddress, setHAddress] = useState('');
  const [hPhone, setHPhone] = useState('');
  const [hRating, setHRating] = useState(4.0);
  const [hLat, setHLat] = useState(37.7749);
  const [hLng, setHLng] = useState(-122.4194);
  const [hSpecialties, setHSpecialties] = useState('');
  const [hBeds, setHBeds] = useState(10);
  const [isHSubmitting, setIsHSubmitting] = useState(false);

  // Settings State
  const [aiModel, setAiModel] = useState(settings.aiModel || 'gemini-3.5-flash');
  const [systemInstruction, setSystemInstruction] = useState(settings.systemInstruction || '');
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode || false);
  const [emergencyContact, setEmergencyContact] = useState(settings.emergencyContact || '108');
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [isSettingsSubmitting, setIsSettingsSubmitting] = useState(false);

  // Refresh Analytics trigger
  const handleRefreshStats = () => {
    onTriggerRefreshStats();
  };

  const handleOpenHospitalCreate = () => {
    setEditingHospital(null);
    setHName('');
    setHType('Hospital');
    setHAddress('');
    setHPhone('');
    setHRating(4.5);
    setHLat(37.7612);
    setHLng(-122.4215);
    setHSpecialties('');
    setHBeds(15);
    setHospitalFormOpen(true);
  };

  const handleOpenHospitalEdit = (h: Hospital) => {
    setEditingHospital(h);
    setHName(h.name);
    setHType(h.type);
    setHAddress(h.address);
    setHPhone(h.phone);
    setHRating(h.rating);
    setHLat(h.lat);
    setHLng(h.lng);
    setHSpecialties(h.specialties ? h.specialties.join(', ') : '');
    setHBeds(h.bedsAvailable || 0);
    setHospitalFormOpen(true);
  };

  const handleSubmitHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsHSubmitting(true);
    try {
      const payload = {
        id: editingHospital?.id || undefined,
        name: hName,
        type: hType,
        address: hAddress,
        phone: hPhone,
        rating: hRating,
        lat: hLat,
        lng: hLng,
        specialties: hSpecialties.split(',').map((s: string) => s.trim()).filter((s: string) => s.length > 0),
        bedsAvailable: hType === 'Pharmacy' ? undefined : Number(hBeds)
      };
      await onSaveHospital(payload);
      setHospitalFormOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsHSubmitting(false);
    }
  };

  const handleSubmitSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSettingsSubmitting(true);
    setSettingsSaved(false);
    try {
      const payload = { aiModel, systemInstruction, maintenanceMode, emergencyContact };
      await onSaveSettings(payload);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSettingsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-6 space-y-6" id="admin-portal-root">
      
      {/* Title block */}
      <div className="border-b border-slate-200 pb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl tracking-tight text-slate-900">
            System Operations Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Control clinical systems settings, evaluate diagnostics analytics, and manage verified directory providers.</p>
        </div>

        {/* Tab List */}
        <div className="flex bg-slate-100 rounded-xl p-1 shrink-0 self-start">
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'analytics' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            System Analytics
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Users Registry
          </button>
          <button
            onClick={() => setActiveTab('hospitals')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'hospitals' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Directory Providers
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'settings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            AI Settings
          </button>
        </div>
      </div>

      {/* Workspace Area */}
      <div>
        
        {/* TAB 1: ANALYTICS & HIGH QUALITY VISUAL SHAPE CHARTS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            
            {/* Quick Metrics */}
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-4.5 shadow-sm">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase font-mono tracking-wider">Total Patients</span>
                  <span className="text-slate-900 font-extrabold text-2xl block mt-1">{stats.totalPatients}</span>
                  <span className="text-[10px] text-emerald-600 font-semibold block mt-1">✓ Live Patients Registries</span>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4.5 shadow-sm">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase font-mono tracking-wider">Verified Doctors</span>
                  <span className="text-slate-900 font-extrabold text-2xl block mt-1">{stats.totalDoctors}</span>
                  <span className="text-[10px] text-sky-600 font-semibold block mt-1">✓ Clinical Oversight</span>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4.5 shadow-sm">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase font-mono tracking-wider">AI Consultations</span>
                  <span className="text-slate-900 font-extrabold text-2xl block mt-1">{stats.totalConsultations}</span>
                  <span className="text-[10px] text-slate-500 font-semibold block mt-1">Average {stats.averageConfidence}% confidence</span>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-4.5 shadow-sm relative">
                  <button 
                    onClick={handleRefreshStats}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-sky-600 p-1 rounded-lg transition-colors cursor-pointer"
                    title="Refresh stats"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <span className="block text-[10px] font-bold text-slate-400 uppercase font-mono tracking-wider">Pending Audits</span>
                  <span className="text-amber-600 font-extrabold text-2xl block mt-1">{stats.pendingReviews}</span>
                  <span className="text-[10px] text-amber-600 font-semibold block mt-1">⚠️ Awaiting Physician review</span>
                </div>
              </div>
            )}

            {/* Visual SVG Charting widgets */}
            {stats && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Chart 1: Consultation Trends Area Chart (SVG) */}
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                  <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                    <BarChart3 className="h-4.5 w-4.5 text-sky-500" />
                    Clinical Case Volume (Last 7 Days)
                  </h3>
                  
                  <div className="h-[240px] w-full relative flex items-end pt-6">
                    {/* Y Axis markings */}
                    <div className="absolute left-0 inset-y-6 flex flex-col justify-between text-[10px] font-mono text-slate-400">
                      <span>10</span>
                      <span>5</span>
                      <span>0</span>
                    </div>

                    {/* SVG Vector chart */}
                    <svg className="h-[200px] w-full ml-6 overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                      {/* Gridlines */}
                      <line x1="0" y1="0" x2="100" y2="0" stroke="#f1f5f9" strokeWidth="0.5" />
                      <line x1="0" y1="50" x2="100" y2="50" stroke="#f1f5f9" strokeWidth="0.5" />
                      <line x1="0" y1="100" x2="100" y2="100" stroke="#e2e8f0" strokeWidth="1" />

                      {/* Area geometry under plot path */}
                      <path 
                        d={`M 0 100 
                            L 0 ${100 - (stats.consultationTrends[0]?.count || 0) * 10}
                            C 16 ${100 - (stats.consultationTrends[1]?.count || 0) * 10}, 16 ${100 - (stats.consultationTrends[2]?.count || 0) * 10}, 33 ${100 - (stats.consultationTrends[2]?.count || 0) * 10}
                            C 50 ${100 - (stats.consultationTrends[3]?.count || 0) * 10}, 50 ${100 - (stats.consultationTrends[4]?.count || 0) * 10}, 66 ${100 - (stats.consultationTrends[4]?.count || 0) * 10}
                            C 83 ${100 - (stats.consultationTrends[5]?.count || 0) * 10}, 83 ${100 - (stats.consultationTrends[6]?.count || 0) * 10}, 100 ${100 - (stats.consultationTrends[6]?.count || 0) * 10}
                            L 100 100 Z`}
                        fill="url(#sky-gradient-area)"
                        opacity="0.15"
                      />

                      {/* Line Plot path */}
                      <path 
                        d={`M 0 ${100 - (stats.consultationTrends[0]?.count || 0) * 10}
                            C 16 ${100 - (stats.consultationTrends[1]?.count || 0) * 10}, 16 ${100 - (stats.consultationTrends[2]?.count || 0) * 10}, 33 ${100 - (stats.consultationTrends[2]?.count || 0) * 10}
                            C 50 ${100 - (stats.consultationTrends[3]?.count || 0) * 10}, 50 ${100 - (stats.consultationTrends[4]?.count || 0) * 10}, 66 ${100 - (stats.consultationTrends[4]?.count || 0) * 10}
                            C 83 ${100 - (stats.consultationTrends[5]?.count || 0) * 10}, 83 ${100 - (stats.consultationTrends[6]?.count || 0) * 10}, 100 ${100 - (stats.consultationTrends[6]?.count || 0) * 10}`}
                        fill="none"
                        stroke="#0284c7"
                        strokeWidth="2.5"
                      />

                      {/* Gradients declarations */}
                      <defs>
                        <linearGradient id="sky-gradient-area" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0284c7" />
                          <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                    </svg>

                    {/* X Axis label row */}
                    <div className="absolute inset-x-6 bottom-0 flex justify-between text-[9px] font-bold text-slate-400 font-mono pt-1">
                      {stats.consultationTrends.map((trend, i) => (
                        <span key={i} className="text-center">{trend.date}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Chart 2: Disease distribution panel */}
                <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                  <h3 className="font-display font-bold text-slate-900 text-sm">
                    Prevalent AI Diagnoses
                  </h3>

                  <div className="space-y-3 pt-2">
                    {stats.diseaseDistribution.map((item, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span className="truncate max-w-[160px]">{item.disease}</span>
                          <span className="font-mono text-slate-500">{item.count} cases</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div 
                            className="bg-gradient-to-r from-sky-500 to-indigo-500 h-1.5 rounded-full" 
                            style={{ width: `${(item.count / Math.max(...stats.diseaseDistribution.map(x => x.count), 1)) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}

                    {stats.diseaseDistribution.length === 0 && (
                      <div className="text-center py-16 text-slate-400 text-xs">
                        Awaiting data collection logs.
                      </div>
                    )}
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

        {/* TAB 2: MANAGE USERS */}
        {activeTab === 'users' && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                System Registered Accounts
              </span>
              <span className="text-xs text-slate-400 font-medium">{users.length} Accounts Active</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-slate-800">
                <thead className="bg-slate-100/50 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200 text-left">
                  <tr>
                    <th className="px-5 py-3">Account Details</th>
                    <th className="px-5 py-3">Assigned Role</th>
                    <th className="px-5 py-3">Attributes</th>
                    <th className="px-5 py-3">Verify Doctor</th>
                    <th className="px-5 py-3 text-right">Administrative</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{user.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{user.email}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          user.role === 'admin' 
                            ? 'bg-rose-50 text-rose-700 border border-rose-100'
                            : user.role === 'doctor'
                            ? 'bg-sky-50 text-sky-700 border border-sky-100'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        {user.role === 'doctor' ? (
                          <div className="text-slate-500 leading-relaxed">
                            <strong>{user.specialty || 'General'}</strong> | {user.hospital || 'Private Clinic'}
                          </div>
                        ) : user.role === 'patient' ? (
                          <div className="text-slate-500 leading-relaxed">
                            Age: <strong>{user.age || 'N/A'}</strong> | Gender: {user.gender || 'N/A'} | Blood: {user.bloodType || 'N/A'}
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">Full Platform Control</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {user.role === 'doctor' && (
                          <button
                            onClick={() => onVerifyDoctor(user.id, !user.verified)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                              user.verified 
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70' 
                                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            {user.verified ? 'Verified Clinical' : 'Verify Credentials'}
                          </button>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => {
                            if (window.confirm(`Permanently remove ${user.name} from the database?`)) {
                              onDeleteUser(user.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Delete Account"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: MANAGE DIRECTORY PROVIDERS */}
        {activeTab === 'hospitals' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm">Emergency Providers Directory</h3>
                <p className="text-xs text-slate-500 mt-0.5">Maintain physical healthcare clinics, specialized cardiology hospitals, and verified night pharmacies.</p>
              </div>

              <button
                onClick={handleOpenHospitalCreate}
                className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="h-4 w-4" />
                Add New Provider
              </button>
            </div>

            {/* Hospital form editor */}
            {hospitalFormOpen && (
              <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-xl space-y-4">
                <div className="border-b border-slate-800 pb-3 flex justify-between items-center">
                  <h4 className="font-display font-bold text-slate-200 text-sm">
                    {editingHospital ? `Modify Hospital: ${editingHospital.name}` : 'Append Healthcare Provider'}
                  </h4>
                  <button 
                    onClick={() => setHospitalFormOpen(false)}
                    className="text-slate-400 hover:text-white text-xs font-bold"
                  >
                    Cancel
                  </button>
                </div>

                <form onSubmit={handleSubmitHospital} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Provider Name</label>
                    <input 
                      type="text" required value={hName} onChange={(e) => setHName(e.target.value)}
                      placeholder="e.g. St. Jude Hospital"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Classification Type</label>
                    <select 
                      value={hType} onChange={(e) => setHType(e.target.value as any)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 focus:outline-none focus:border-sky-500"
                    >
                      <option value="Hospital">Hospital (Critical Care)</option>
                      <option value="Clinic">Clinic (Urgent/Outpatient)</option>
                      <option value="Pharmacy">Pharmacy (Wellness/Prescription)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Phone Contact</label>
                    <input 
                      type="text" value={hPhone} onChange={(e) => setHPhone(e.target.value)}
                      placeholder="e.g. 555-0100"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Street Address</label>
                    <input 
                      type="text" required value={hAddress} onChange={(e) => setHAddress(e.target.value)}
                      placeholder="e.g. 101 Hospital Blvd, San Francisco, CA"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Star Rating</label>
                    <input 
                      type="number" step="0.1" min="1" max="5" value={hRating} onChange={(e) => setHRating(Number(e.target.value))}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Latitude coordinate</label>
                    <input 
                      type="number" step="0.0001" value={hLat} onChange={(e) => setHLat(Number(e.target.value))}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 focus:outline-none focus:border-sky-500 font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Longitude coordinate</label>
                    <input 
                      type="number" step="0.0001" value={hLng} onChange={(e) => setHLng(Number(e.target.value))}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 focus:outline-none focus:border-sky-500 font-mono"
                    />
                  </div>
                  {hType !== 'Pharmacy' ? (
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Available Beds Count</label>
                      <input 
                        type="number" min="0" value={hBeds} onChange={(e) => setHBeds(Number(e.target.value))}
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 focus:outline-none focus:border-sky-500 font-mono"
                      />
                    </div>
                  ) : <div />}

                  <div className="md:col-span-3 space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Specialties offered (Separated by comma)</label>
                    <input 
                      type="text" value={hSpecialties} onChange={(e) => setHSpecialties(e.target.value)}
                      placeholder="e.g. Cardiology, Emergency, Neurology, Pediatrics"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="md:col-span-3 pt-2 text-right">
                    <button
                      type="submit"
                      disabled={isHSubmitting}
                      className="bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-lg px-4 py-2 transition-all cursor-pointer shadow-sm"
                    >
                      {isHSubmitting ? 'Saving to Database...' : editingHospital ? 'Update Provider' : 'Append Provider'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Provider Grid Directory list */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {hospitals.map((h) => (
                <div key={h.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider font-mono ${
                        h.type === 'Hospital' 
                          ? 'bg-rose-50 text-rose-700 border border-rose-100'
                          : h.type === 'Clinic'
                          ? 'bg-sky-50 text-sky-700 border border-sky-100'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      }`}>
                        {h.type}
                      </span>
                      <div className="flex items-center gap-0.5 text-xs font-bold text-amber-500">
                        <Star className="h-3 w-3 fill-amber-500" />
                        {h.rating}
                      </div>
                    </div>

                    <h4 className="font-display font-bold text-slate-900 text-sm mt-2">{h.name}</h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-1">{h.address}</p>
                    
                    {h.specialties && h.specialties.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {h.specialties.map((spec, i) => (
                          <span key={i} className="bg-slate-50 text-slate-500 text-[9px] font-bold border border-slate-100 px-1.5 py-0.5 rounded">
                            {spec}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-between items-center border-t border-slate-100 pt-3 text-xs text-slate-500 mt-4">
                    <span>
                      {h.type !== 'Pharmacy' && h.bedsAvailable !== undefined ? (
                        <strong>{h.bedsAvailable} Beds Free</strong>
                      ) : (
                        <span className="italic">Pharmacy Supply</span>
                      )}
                    </span>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleOpenHospitalEdit(h)}
                        className="p-1 text-slate-400 hover:text-sky-600 transition-colors cursor-pointer"
                        title="Edit entry"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Permanently remove ${h.name} from directory?`)) {
                            onDeleteHospital(h.id);
                          }
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                        title="Delete entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: SYSTEM AI INSTANTIATOR & SETTINGS */}
        {activeTab === 'settings' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm max-w-3xl mx-auto space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Settings className="h-4.5 w-4.5 text-sky-500" />
                AI Model Deployment Configurator
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Maintain system instructions, tune predictive models, and customize guidelines.</p>
            </div>

            <form onSubmit={handleSubmitSettings} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Gemini Engine Model Target</label>
                  <select 
                    value={aiModel} onChange={(e) => setAiModel(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:border-sky-500 text-slate-800 font-mono text-xs font-semibold"
                  >
                    <option value="gemini-3.5-flash">gemini-3.5-flash (Standard - Highly Recommended)</option>
                    <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview (Paid Key Required)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Emergency Contact Line</label>
                  <input 
                    type="text" value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="e.g. 108"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:border-sky-500 text-slate-800 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">AI System Instruction Prompt</label>
                <textarea 
                  value={systemInstruction} onChange={(e) => setSystemInstruction(e.target.value)}
                  rows={4}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:border-sky-500 text-slate-800 leading-relaxed font-mono"
                  placeholder="You are a clinical decision support system..."
                />
              </div>

              <div className="border border-slate-150 rounded-xl p-4 flex justify-between items-center bg-slate-50/50">
                <div className="flex gap-2 items-start text-xs">
                  <ShieldAlert className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800 block">Deploy Clinical Maintenance Mode</span>
                    <span className="text-slate-500 leading-relaxed text-[11px]">When activated, patients will see a standby notice. System diagnostics are paused.</span>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={maintenanceMode} 
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-500"></div>
                </label>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-400 italic">Configuration logs persist immediately to server disk</span>
                
                <button
                  type="submit"
                  disabled={isSettingsSubmitting}
                  className="bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl px-5 py-2.5 transition-all shadow-md shadow-sky-600/10 cursor-pointer flex items-center gap-1.5"
                  id="admin-settings-submit"
                >
                  {isSettingsSubmitting ? 'Deploying Changes...' : settingsSaved ? (
                    <>
                      <Check className="h-4 w-4" />
                      Changes Deployed!
                    </>
                  ) : (
                    'Deploy Model Configuration'
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

      </div>

    </div>
  );
}
