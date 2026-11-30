import React, { useState } from 'react';
import { Calendar, CheckCircle, Clock, Eye, AlertCircle, FileText, Send, User as UserIcon, Activity, ChevronRight, Check } from 'lucide-react';
import { Consultation, User } from '../types';

interface DoctorPortalProps {
  consultations: Consultation[];
  patients: any[];
  onReviewConsultation: (id: string, notes: string, prescription: string) => Promise<void>;
}

export default function DoctorPortal({ consultations, patients, onReviewConsultation }: DoctorPortalProps) {
  const [activeTab, setActiveTab] = useState<'consultations' | 'patients'>('consultations');
  const [selectedConsultation, setSelectedConsultation] = useState<Consultation | null>(null);
  const [doctorNotes, setDoctorNotes] = useState('');
  const [doctorPrescription, setDoctorPrescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  const pendingConsultations = consultations.filter(c => c.status === 'pending');
  const reviewedConsultations = consultations.filter(c => c.status === 'reviewed');

  const handleOpenReview = (c: Consultation) => {
    setSelectedConsultation(c);
    setDoctorNotes(c.doctorNotes || '');
    setDoctorPrescription(c.doctorPrescription || '');
    setSuccessMsg(false);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConsultation) return;

    setIsSubmitting(true);
    setSuccessMsg(false);
    try {
      await onReviewConsultation(selectedConsultation.id, doctorNotes, doctorPrescription);
      setSuccessMsg(true);
      // Update selected report in local view
      setSelectedConsultation({
        ...selectedConsultation,
        status: 'reviewed' as const,
        doctorNotes,
        doctorPrescription,
      });
      setTimeout(() => setSuccessMsg(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSeverityBadgeClass = (severity: string) => {
    switch (severity) {
      case 'Low': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Medium': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'High': return 'bg-orange-50 text-orange-700 border-orange-100';
      case 'Critical': return 'bg-rose-50 text-rose-700 border-rose-100 animate-pulse';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-6 space-y-6" id="doctor-portal-root">
      
      {/* Title */}
      <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-2xl tracking-tight text-slate-900">
            Physician Clinical Portal
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Secure dashboard to verify AI clinical findings, review patient symptoms, and issue prescription cards.</p>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-slate-100 rounded-xl p-1 shrink-0 self-start">
          <button
            onClick={() => setActiveTab('consultations')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'consultations' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
            id="tab-consultations-btn"
          >
            Pending Consultation Audit ({pendingConsultations.length})
          </button>
          <button
            onClick={() => setActiveTab('patients')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'patients' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
            id="tab-patients-btn"
          >
            Patient Directory ({patients.length})
          </button>
        </div>
      </div>

      {/* Main workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: LIST DIRECTORY */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col h-[580px]">
          
          {activeTab === 'consultations' ? (
            <div className="flex flex-col h-full space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Case Audits
                </span>
                <span className="text-xs text-slate-400 font-medium">Click to audit diagnostic history</span>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 space-y-3">
                {/* Pending first */}
                {pendingConsultations.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => handleOpenReview(c)}
                    className={`p-3 border rounded-xl cursor-pointer transition-all text-left ${
                      selectedConsultation?.id === c.id 
                        ? 'border-sky-500 bg-sky-50/20 ring-1 ring-sky-500/20' 
                        : 'border-amber-200 bg-amber-50/10 hover:border-amber-300'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider font-mono">
                        <Clock className="h-2.5 w-2.5" />
                        Awaiting Audit
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>

                    <h4 className="font-display font-bold text-slate-900 text-sm mt-2 line-clamp-1">{c.predictedDisease}</h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-1">Patient: {c.patientName} | Age: {c.patientAge}</p>
                    
                    <div className="flex items-center justify-between border-t border-slate-100 mt-3 pt-2 text-xs text-slate-400">
                      <span className="truncate max-w-[180px]">Symptoms: {c.symptoms.join(', ')}</span>
                      <span className="font-extrabold text-slate-500">{c.confidence}% Conf.</span>
                    </div>
                  </div>
                ))}

                {/* Reviewed next */}
                {reviewedConsultations.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => handleOpenReview(c)}
                    className={`p-3 border rounded-xl cursor-pointer transition-all text-left ${
                      selectedConsultation?.id === c.id 
                        ? 'border-sky-500 bg-sky-50/20 ring-1 ring-sky-500/20' 
                        : 'border-slate-200 bg-slate-50/20 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider font-mono">
                        <CheckCircle className="h-2.5 w-2.5" />
                        Audited
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>

                    <h4 className="font-display font-bold text-slate-700 text-sm mt-2 line-clamp-1">{c.predictedDisease}</h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-1">Patient: {c.patientName} | Age: {c.patientAge}</p>
                    
                    <div className="flex items-center justify-between border-t border-slate-100 mt-3 pt-2 text-xs text-slate-400">
                      <span>Reviewed by Dr.</span>
                      <span className="font-bold text-slate-500">View case</span>
                    </div>
                  </div>
                ))}

                {consultations.length === 0 && (
                  <div className="text-center py-24 text-slate-400 text-xs">
                    No clinical logs or cases are currently stored in the registry.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col h-full space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Patient Roster
                </span>
                <span className="text-xs text-slate-400 font-medium">{patients.length} Total Patients</span>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 space-y-3">
                {patients.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 border border-slate-200 rounded-xl bg-slate-50/20 text-left space-y-2.5"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                          <UserIcon className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="font-display font-bold text-slate-900 text-sm">{p.name}</h4>
                          <span className="text-[10px] text-slate-400 font-mono">{p.email}</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide">
                        {p.gender || 'Unspecified'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[10px] bg-slate-50 p-2 rounded-lg border border-slate-100/60 text-center">
                      <div>
                        <span className="block text-[8px] font-bold text-slate-400 uppercase">Age</span>
                        <span className="text-slate-800 font-extrabold">{p.age || 'N/A'} yrs</span>
                      </div>
                      <div>
                        <span className="block text-[8px] font-bold text-slate-400 uppercase">Blood Type</span>
                        <span className="text-slate-800 font-extrabold">{p.bloodType || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="block text-[8px] font-bold text-slate-400 uppercase">Consults</span>
                        <span className="text-slate-800 font-extrabold">{p.consultationsCount} logged</span>
                      </div>
                    </div>
                  </div>
                ))}

                {patients.length === 0 && (
                  <div className="text-center py-24 text-slate-400 text-xs">
                    No active patients are currently registered in your care.
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN: REVIEWS WORKSPACE */}
        <div className="lg:col-span-7">
          
          {selectedConsultation ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-6">
              
              {/* Consultation header block */}
              <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs mb-1">
                    <span className="font-bold text-slate-400 uppercase font-mono">Clinical Audit ID:</span>
                    <span className="font-mono text-slate-900">#{selectedConsultation.id.slice(0, 8).toUpperCase()}</span>
                  </div>
                  <h3 className="font-display font-extrabold text-slate-900 text-lg leading-tight">
                    {selectedConsultation.predictedDisease}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Patient Name: <strong>{selectedConsultation.patientName}</strong> | Age: {selectedConsultation.patientAge} | Gender: {selectedConsultation.patientGender}
                  </p>
                </div>

                <div className={`border rounded-xl px-2.5 py-1 text-center ${getSeverityBadgeClass(selectedConsultation.severity)}`}>
                  <span className="block text-[8px] font-bold uppercase tracking-wider font-mono opacity-60">Severity</span>
                  <span className="font-extrabold text-xs">{selectedConsultation.severity}</span>
                </div>
              </div>

              {/* Symptoms reported */}
              <div className="space-y-1.5 text-xs">
                <span className="font-bold text-slate-400 uppercase">Symptoms Reported by Patient</span>
                <p className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-slate-800 font-semibold leading-relaxed">
                  {selectedConsultation.symptoms.join(', ')}
                </p>
                {selectedConsultation.additionalNotes && (
                  <p className="text-slate-500 italic mt-1 pl-1">
                    Patient context: &quot;{selectedConsultation.additionalNotes}&quot;
                  </p>
                )}
              </div>

              {/* AI Recommendation info */}
              <div className="space-y-2 text-xs">
                <span className="font-bold text-slate-400 uppercase">AI Clinical Guidance Findings</span>
                <div className="p-3.5 bg-sky-50/30 border border-sky-100/50 rounded-xl space-y-2.5 leading-relaxed text-slate-800">
                  <p className="font-medium text-xs">{selectedConsultation.recommendation}</p>
                  
                  {selectedConsultation.differentialDiagnosis && (
                    <div className="border-t border-sky-100/60 pt-2.5">
                      <span className="font-bold text-[9px] text-slate-400 uppercase block mb-1">Differential diagnosis metrics</span>
                      <div className="grid grid-cols-3 gap-2">
                        {selectedConsultation.differentialDiagnosis.map((d, i) => (
                          <div key={i} className="text-center bg-white border border-sky-100 rounded px-1.5 py-1">
                            <span className="block text-[8px] truncate font-medium text-slate-600" title={d.disease}>{d.disease}</span>
                            <span className="font-bold text-[10px] text-sky-700 font-mono">{d.probability}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Physician Review Input Form */}
              <form onSubmit={handleSubmitReview} className="space-y-4 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2 pb-1 text-slate-800">
                  <FileText className="h-4.5 w-4.5 text-sky-600" />
                  <h4 className="font-display font-bold text-sm">Physician Validation Records</h4>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                    Clinical Review & Physician Notes <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    value={doctorNotes}
                    onChange={(e) => setDoctorNotes(e.target.value)}
                    placeholder="Provide professional findings, severity validation, additional symptoms evaluated, or patient guidelines..."
                    rows={4}
                    className="w-full p-3 text-xs bg-slate-50/60 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 text-slate-800 leading-relaxed"
                    id="doctor-notes-textarea"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                    Prescriptions & Medications (Rx Instructions)
                  </label>
                  <textarea
                    value={doctorPrescription}
                    onChange={(e) => setDoctorPrescription(e.target.value)}
                    placeholder="Enter medicine name, exact dosage, schedule, frequency, and pharmacy instructions (e.g. Paracetamol 500mg, twice daily as needed for pain)..."
                    rows={3}
                    className="w-full p-3 text-xs font-mono bg-slate-50/60 border border-slate-200 rounded-xl focus:outline-none focus:border-sky-500 text-slate-800 leading-relaxed"
                    id="doctor-prescriptions-textarea"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-xs text-slate-400 italic">
                    {selectedConsultation.status === 'reviewed' ? (
                      <span className="text-emerald-600 font-bold flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" />
                        This consultation is reviewed and closed
                      </span>
                    ) : (
                      <span>All fields with asterisk (*) are required</span>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || selectedConsultation.status === 'reviewed'}
                    className="bg-sky-600 hover:bg-sky-700 disabled:bg-slate-100 disabled:text-slate-400 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-sky-600/10 cursor-pointer flex items-center gap-1.5 shrink-0"
                    id="doctor-review-submit-btn"
                  >
                    {isSubmitting ? (
                      'Saving Clinical Review...'
                    ) : successMsg ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-white" />
                        Audited & Completed!
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        Submit Official Review & Rx
                      </>
                    )}
                  </button>
                </div>
              </form>

            </div>
          ) : (
            <div className="bg-white border border-slate-200 border-dashed rounded-2xl p-16 text-center text-slate-400 space-y-4 h-[580px] flex flex-col justify-center items-center">
              <div className="h-12 w-12 rounded-full bg-slate-50 text-slate-300 flex items-center justify-center mx-auto">
                <Activity className="h-6 w-6 animate-pulse" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-700 text-base">Clinical Workspace Idle</h3>
                <p className="text-xs max-w-sm mx-auto mt-1">
                  Select a clinical report from the lists on the left to review symptoms, inspect machine learning differential matches, and record direct physician remarks.
                </p>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
