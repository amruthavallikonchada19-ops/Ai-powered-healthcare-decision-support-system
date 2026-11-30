import React, { useState } from 'react';
import { Calendar, Trash2, Printer, ShieldCheck, HeartPulse, FileText, CheckCircle, Clock, Eye, X, AlertCircle } from 'lucide-react';
import { Consultation } from '../types';

interface PatientHistoryProps {
  reports: Consultation[];
  onDeleteReport: (id: string) => Promise<void>;
}

export default function PatientHistory({ reports, onDeleteReport }: PatientHistoryProps) {
  const [selectedReport, setSelectedReport] = useState<Consultation | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this consultation report from your permanent record?')) return;
    setIsDeletingId(id);
    try {
      await onDeleteReport(id);
    } catch (err) {
      console.error(err);
    } finally {
      setIsDeletingId(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Low': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Medium': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'High': return 'bg-orange-50 text-orange-700 border-orange-100';
      case 'Critical': return 'bg-rose-50 text-rose-700 border-rose-100';
      default: return 'bg-slate-50 text-slate-700 border-slate-100';
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-2 sm:px-6 py-6 space-y-6" id="patient-history-root">
      
      {/* Print-Only Template (invisible on normal screen, formats perfectly on page print) */}
      {selectedReport && (
        <div className="hidden print:block space-y-8 p-8" id="clinical-print-template">
          <div className="flex justify-between items-start border-b-2 border-slate-900 pb-5">
            <div>
              <h1 className="font-display font-extrabold text-2xl uppercase tracking-tight">
                Aegis Clinical Systems
              </h1>
              <p className="text-xs text-slate-500 font-mono">HEALTHCARE DECISION SUPPORT SYSTEM REPORT</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold">Report Reference: #{selectedReport.id.slice(0, 8).toUpperCase()}</p>
              <p className="text-xs text-slate-500 font-mono">Date: {new Date(selectedReport.createdAt).toLocaleString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-lg border border-slate-200">
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase">Patient Information</h3>
              <p className="font-bold text-slate-900 text-sm mt-1">{selectedReport.patientName}</p>
              <p className="text-xs text-slate-600 mt-0.5">Age: {selectedReport.patientAge} | Gender: {selectedReport.patientGender}</p>
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase">Analysis Engine</h3>
              <p className="font-bold text-slate-900 text-sm mt-1">Symptom Classifier AI</p>
              <p className="text-xs text-slate-600 mt-0.5">Confidence: {selectedReport.confidence}% | Severity: {selectedReport.severity}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase border-b border-slate-200 pb-1">Reported Symptoms</h3>
              <p className="text-sm font-semibold text-slate-800 mt-1.5">{selectedReport.symptoms.join(', ')}</p>
              {selectedReport.additionalNotes && (
                <p className="text-xs text-slate-500 italic mt-1">Context: &quot;{selectedReport.additionalNotes}&quot;</p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase border-b border-slate-200 pb-1">Primary Predicted Condition</h3>
              <h4 className="font-bold text-slate-900 text-base mt-1.5">{selectedReport.predictedDisease}</h4>
              <p className="text-sm text-slate-700 mt-1 leading-relaxed">{selectedReport.recommendation}</p>
            </div>

            {selectedReport.differentialDiagnosis && selectedReport.differentialDiagnosis.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase border-b border-slate-200 pb-1">Differential Diagnosis Proximities</h3>
                <div className="mt-2 space-y-1">
                  {selectedReport.differentialDiagnosis.map((diff, i) => (
                    <div key={i} className="flex justify-between text-xs py-0.5">
                      <span>{diff.disease}</span>
                      <span className="font-bold font-mono">{diff.probability}% Probability</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase border-b border-slate-200 pb-1">Actionable Precautions</h3>
              <ul className="list-disc list-inside mt-1.5 text-xs space-y-1 text-slate-700">
                {selectedReport.precautions.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>

            {/* Doctor Review Section */}
            {selectedReport.status === 'reviewed' && (
              <div className="bg-sky-50 border border-sky-200 p-4 rounded-lg space-y-3">
                <div className="flex justify-between text-xs border-b border-sky-200 pb-1 font-semibold text-sky-800">
                  <span>CLINICAL DIAGNOSIS NOTES</span>
                  <span>Reviewed By: {selectedReport.doctorName}</span>
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-bold uppercase">Physician Remarks</p>
                  <p className="text-xs text-slate-800 mt-0.5 leading-relaxed">{selectedReport.doctorNotes}</p>
                </div>
                {selectedReport.doctorPrescription && (
                  <div>
                    <p className="text-xs text-slate-500 font-bold uppercase">Rx Prescriptions</p>
                    <p className="text-xs text-slate-800 mt-0.5 font-mono leading-relaxed">{selectedReport.doctorPrescription}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-slate-300 pt-6 mt-12 space-y-3">
            <p className="text-[10px] text-slate-400 leading-relaxed italic text-justify">
              Clinical Disclaimer: This document is an automated clinical decision support record. Aegis AI algorithms are designed for educational awareness and case management. These indicators must be clinical validated by a credentialed health practitioner.
            </p>
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
              <span>Verified System Digital Signature: AEGIS_AI_CONFIRMED</span>
              <span>Page 1 of 1</span>
            </div>
          </div>
        </div>
      )}

      {/* Normal Display Header */}
      <div className="border-b border-slate-200 pb-4 flex justify-between items-center no-print">
        <div>
          <h1 className="font-display font-extrabold text-2xl tracking-tight text-slate-900">
            My Medical & AI Consultation Logs
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Secure history of symptom reports, AI model findings, and physician prescription cards.</p>
        </div>

        <div className="flex h-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 px-3 py-1.5 text-xs font-semibold gap-1.5">
          <FileText className="h-4 w-4" />
          {reports.length} Records
        </div>
      </div>

      {/* Reports Listing (Grid Layout) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 no-print">
        {reports.map((report) => (
          <div
            key={report.id}
            onClick={() => setSelectedReport(report)}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all text-left flex flex-col justify-between cursor-pointer group"
          >
            <div>
              {/* Card Title & Status Badge */}
              <div className="flex justify-between items-start mb-3 gap-2">
                <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider font-mono ${
                  report.status === 'reviewed'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    : 'bg-amber-50 text-amber-700 border border-amber-100'
                }`}>
                  {report.status === 'reviewed' ? (
                    <>
                      <CheckCircle className="h-2.5 w-2.5" />
                      Reviewed by Dr.
                    </>
                  ) : (
                    <>
                      <Clock className="h-2.5 w-2.5" />
                      Pending Review
                    </>
                  )}
                </span>

                <button
                  onClick={(e) => handleDelete(report.id, e)}
                  disabled={isDeletingId === report.id}
                  className="p-1 rounded-md text-slate-400 hover:text-red-500 hover:bg-slate-100 transition-colors"
                  title="Delete record"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* Disease Heading */}
              <h3 className="font-display font-bold text-slate-950 text-base leading-tight tracking-tight line-clamp-1 mb-1.5 group-hover:text-sky-600 transition-colors">
                {report.predictedDisease}
              </h3>

              {/* Symptoms */}
              <p className="text-xs text-slate-500 line-clamp-1">
                <strong>Symptoms:</strong> {report.symptoms.join(', ')}
              </p>

              {/* Notes Context if any */}
              {report.additionalNotes && (
                <p className="text-xs text-slate-400 italic line-clamp-1 mt-1">
                  &quot;{report.additionalNotes}&quot;
                </p>
              )}

              {/* Quick stats panel */}
              <div className="flex gap-2.5 mt-4">
                <div className="bg-slate-50 border border-slate-100/80 rounded-lg px-2.5 py-1 text-center">
                  <span className="block text-[8px] font-bold text-slate-400 uppercase font-mono tracking-wider">Confidence</span>
                  <span className="text-slate-800 font-extrabold text-xs">{report.confidence}%</span>
                </div>
                <div className={`border rounded-lg px-2.5 py-1 text-center ${getSeverityColor(report.severity)}`}>
                  <span className="block text-[8px] font-bold opacity-60 uppercase font-mono tracking-wider">Severity</span>
                  <span className="font-extrabold text-xs">{report.severity}</span>
                </div>
              </div>
            </div>

            {/* Card footer details */}
            <div className="flex items-center justify-between border-t border-slate-100 mt-5 pt-3 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {new Date(report.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
              </span>

              <span className="inline-flex items-center gap-1 text-sky-600 font-semibold text-xs group-hover:translate-x-0.5 transition-transform">
                <Eye className="h-3.5 w-3.5" />
                Inspect Card
              </span>
            </div>
          </div>
        ))}

        {reports.length === 0 && (
          <div className="col-span-full bg-white border border-slate-200 border-dashed rounded-2xl p-16 text-center text-slate-400 space-y-4">
            <div className="h-12 w-12 rounded-full bg-slate-50 text-slate-300 flex items-center justify-center mx-auto">
              <HeartPulse className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-700 text-base">No Consultations Saved</h3>
              <p className="text-xs max-w-sm mx-auto mt-1">
                You have not run any diagnostics or saved any consultation reports to your history yet. Run a symptom checker to begin!
              </p>
            </div>
          </div>
        )}
      </div>

      {/* DETAIL MODAL PANEL / PRINT DISPATCH */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 no-print" id="consultation-inspect-modal">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl p-5 sm:p-6 space-y-6">
            
            {/* Modal Title */}
            <div className="flex justify-between items-start border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold text-sky-600 font-mono tracking-wider uppercase">Case Consultation Inspect</span>
                  <span className="h-1 w-1 rounded-full bg-slate-300"></span>
                  <span className="text-xs text-slate-400 font-mono">#{selectedReport.id.slice(0, 8).toUpperCase()}</span>
                </div>
                <h2 className="font-display font-extrabold text-slate-900 text-lg sm:text-xl leading-tight">
                  {selectedReport.predictedDisease}
                </h2>
              </div>
              
              <button
                onClick={() => setSelectedReport(null)}
                className="hover:bg-slate-100 p-1 rounded-lg text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 border border-slate-200/60 p-3 rounded-xl text-center">
              <div>
                <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider font-mono">Confidence</span>
                <span className="text-slate-800 font-extrabold text-sm">{selectedReport.confidence}%</span>
              </div>
              <div className={`border rounded-lg ${getSeverityColor(selectedReport.severity)}`}>
                <span className="block text-[8px] font-bold opacity-60 uppercase tracking-wider font-mono">Severity</span>
                <span className="font-extrabold text-sm">{selectedReport.severity}</span>
              </div>
              <div>
                <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider font-mono">Logs Timestamp</span>
                <span className="text-slate-800 font-bold text-xs">
                  {new Date(selectedReport.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
              <div>
                <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider font-mono">Review Status</span>
                <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider mt-0.5 ${
                  selectedReport.status === 'reviewed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {selectedReport.status}
                </span>
              </div>
            </div>

            {/* Reported Symptoms */}
            <div className="space-y-1.5 text-xs">
              <h4 className="font-bold text-slate-500 uppercase tracking-wider">Reported Symptoms</h4>
              <p className="text-slate-800 font-semibold bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                {selectedReport.symptoms.join(', ')}
              </p>
              {selectedReport.additionalNotes && (
                <p className="text-slate-500 italic mt-1 pl-1">
                  &quot;{selectedReport.additionalNotes}&quot;
                </p>
              )}
            </div>

            {/* Recommendations */}
            <div className="space-y-1.5 text-xs">
              <h4 className="font-bold text-slate-500 uppercase tracking-wider">Clinical Action Plan</h4>
              <div className="bg-sky-50/40 border border-sky-100/60 rounded-xl p-3 text-slate-800 text-sm leading-relaxed">
                {selectedReport.recommendation}
              </div>
            </div>

            {/* Clinician notes */}
            {selectedReport.status === 'reviewed' ? (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center text-xs font-bold border-b border-slate-200 pb-1.5 text-slate-700">
                  <span className="flex items-center gap-1 text-emerald-700">
                    <CheckCircle className="h-4 w-4" />
                    LICENSED PHYSICIAN DIAGNOSIS & REMARKS
                  </span>
                  <span>Reviewer: {selectedReport.doctorName}</span>
                </div>
                
                <div className="space-y-2">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Doctor&apos;s Findings & Directives</span>
                    <p className="text-xs text-slate-800 mt-1 leading-relaxed bg-white border border-slate-100 p-2 rounded-lg">{selectedReport.doctorNotes}</p>
                  </div>
                  {selectedReport.doctorPrescription && (
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Prescriptions (Rx Order)</span>
                      <p className="text-xs text-slate-800 font-mono mt-1 leading-relaxed bg-white border border-slate-100 p-2 rounded-lg whitespace-pre-line">{selectedReport.doctorPrescription}</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-100/80 rounded-xl p-4 flex gap-3 text-xs text-amber-800">
                <AlertCircle className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-amber-950 mb-0.5">Awaiting Clinician Validation</span>
                  This case has been logged securely. Certified health practitioners in the system can audit this report, review Gemini differential analysis, and append direct prescription cards.
                </div>
              </div>
            )}

            {/* Modal Controls */}
            <div className="flex flex-col sm:flex-row gap-3 border-t border-slate-100 pt-4 shrink-0">
              <button
                onClick={() => setSelectedReport(null)}
                className="flex-1 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer text-center"
              >
                Close Modal
              </button>
              <button
                onClick={handlePrint}
                className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-950 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-slate-950/10"
                id="modal-print-btn"
              >
                <Printer className="h-4 w-4" />
                Print Clinical PDF Report
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
