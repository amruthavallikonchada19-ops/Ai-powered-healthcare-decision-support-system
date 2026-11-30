import React, { useState } from 'react';
import { Search, Info, Plus, X, HeartPulse, Sparkles, Loader2, AlertTriangle, ShieldCheck, HelpCircle } from 'lucide-react';
import { Consultation } from '../types';

interface SymptomCheckerProps {
  onPredict: (symptoms: string[], additionalNotes: string) => Promise<any>;
  onSaveReport: (report: any) => Promise<void>;
  onNavigateToHospitals: () => void;
  userAge?: number;
  userGender?: string;
}

// Comprehensive standard clinical symptoms list for quick search
const PRESETS_SYMPTOMS = [
  'Fever', 'Dry Cough', 'Shortness of Breath', 'Chest Pain', 'Fatigue', 
  'Headache', 'Rash', 'Itching', 'Stomach Pain', 'Nausea', 'Vomiting', 
  'Diarrhea', 'Sneezing', 'Runny Nose', 'Sore Throat', 'Muscle Aches', 
  'Loss of Taste', 'Loss of Smell', 'Chills', 'Dizziness', 'Joint Pain'
];

export default function SymptomChecker({ onPredict, onSaveReport, onNavigateToHospitals, userAge, userGender }: SymptomCheckerProps) {
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [predictionResult, setPredictionResult] = useState<any | null>(null);
  const [savedReportId, setSavedReportId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // Filter symptoms list by query
  const filteredPresets = PRESETS_SYMPTOMS.filter(s => 
    s.toLowerCase().includes(searchQuery.toLowerCase()) && 
    !selectedSymptoms.includes(s)
  );

  const toggleSymptom = (symptom: string) => {
    if (selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms(selectedSymptoms.filter(s => s !== symptom));
    } else {
      setSelectedSymptoms([...selectedSymptoms, symptom]);
    }
  };

  const handleCustomSymptomAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (query && !selectedSymptoms.includes(query)) {
      setSelectedSymptoms([...selectedSymptoms, query]);
      setSearchQuery('');
    }
  };

  const handleClear = () => {
    setSelectedSymptoms([]);
    setAdditionalNotes('');
    setPredictionResult(null);
    setSavedReportId(null);
    setSaveStatus('idle');
  };

  const handleSubmit = async () => {
    if (selectedSymptoms.length === 0) return;
    setIsLoading(true);
    setPredictionResult(null);
    setSavedReportId(null);
    setSaveStatus('idle');

    try {
      const result = await onPredict(selectedSymptoms, additionalNotes);
      setPredictionResult(result);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveReport = async () => {
    if (!predictionResult) return;
    setSaveStatus('saving');
    try {
      const reportPayload = {
        symptoms: selectedSymptoms,
        additionalNotes,
        predictedDisease: predictionResult.disease,
        confidence: predictionResult.confidence,
        severity: predictionResult.severity,
        recommendation: predictionResult.recommendation,
        differentialDiagnosis: predictionResult.differentialDiagnosis,
        precautions: predictionResult.precautions,
        urgency: predictionResult.urgency,
        disclaimer: predictionResult.disclaimer
      };
      await onSaveReport(reportPayload);
      setSaveStatus('saved');
    } catch (e) {
      console.error(e);
      setSaveStatus('error');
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
    <div className="space-y-8 max-w-5xl mx-auto px-1 sm:px-4 py-4" id="symptom-checker-root">
      
      {/* Header and Disclaimer */}
      <div className="bg-gradient-to-r from-sky-500 to-indigo-600 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-sky-500/10">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold mb-4 border border-white/15">
            <Sparkles className="h-3.5 w-3.5" />
            Empowered by Gemini AI
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight mb-2">
            Aegis Clinical Symptom Intelligence
          </h1>
          <p className="text-sky-100/90 text-sm sm:text-base leading-relaxed">
            Search symptoms, analyze indicators, and generate professional differential diagnostics instantly. Supported by the latest Gemini 3.5 LLMs and clinical guideline models.
          </p>
        </div>
      </div>

      <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 flex gap-3 text-sm text-amber-800 leading-relaxed shadow-sm">
        <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-950 block mb-0.5">Clinical Disclaimer & Intent Statement</span>
          This clinical checker is an AI-powered diagnostic helper and decision support utility. It is <strong className="text-amber-950">not an alternative to official medical diagnosis, lab screenings, or direct clinical consultations</strong>. In case of serious physical pain or acute medical emergency, immediately dial emergency dispatch (108) or visit the nearest emergency care hospital.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* SYMPTOM PICKER SECTION */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="font-display font-bold text-slate-900 text-lg flex items-center gap-2">
              <HeartPulse className="h-5 w-5 text-sky-500" />
              Symptom Selector
            </h2>
            <p className="text-xs text-slate-500 mt-1">Select all indicators to improve diagnostic accuracy.</p>
          </div>

          {/* Selected Symptoms */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2.5">
              Active Indicators ({selectedSymptoms.length})
            </label>
            {selectedSymptoms.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs">
                No active indicators selected yet.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                {selectedSymptoms.map((s, idx) => (
                  <span 
                    key={idx} 
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-100 text-sky-800 text-xs font-medium"
                  >
                    {s}
                    <button 
                      onClick={() => toggleSymptom(s)}
                      className="hover:bg-sky-100 rounded-full p-0.5 text-sky-600 transition-colors cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Search Input */}
          <form onSubmit={handleCustomSymptomAdd} className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              Search & Add Symptoms
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search or type custom symptom..."
                className="w-full pl-9 pr-12 py-2 text-sm bg-slate-50/60 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all text-slate-800"
                id="symptom-search-input"
              />
              {searchQuery.trim().length > 0 && (
                <button
                  type="submit"
                  className="absolute right-1.5 top-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-md px-2 py-1 text-xs font-medium cursor-pointer"
                  title="Add custom symptom"
                >
                  Add
                </button>
              )}
            </div>
          </form>

          {/* Presets List */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
              Common Clinical Presets
            </label>
            <div className="flex flex-wrap gap-1.5 max-h-[180px] overflow-y-auto pr-1">
              {filteredPresets.map((symptom, idx) => (
                <button
                  key={idx}
                  onClick={() => toggleSymptom(symptom)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 hover:text-slate-900 hover:border-slate-300 transition-colors text-left cursor-pointer"
                >
                  <Plus className="h-3 w-3 text-slate-400" />
                  {symptom}
                </button>
              ))}
              {filteredPresets.length === 0 && (
                <div className="text-slate-400 text-xs py-2">No matching presets found. Try typing custom symptom.</div>
              )}
            </div>
          </div>

          {/* Additional notes */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
              Patient Context & Notes (Optional)
            </label>
            <textarea
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="e.g. Symptoms worsen during night, had minor travel history, age 28, female..."
              rows={3}
              className="w-full p-2.5 bg-slate-50/60 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 text-slate-800"
              id="symptom-context-input"
            />
          </div>

          {/* Control Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleClear}
              className="flex-1 py-2 text-sm font-semibold border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer text-center"
              id="clear-symptoms-btn"
            >
              Clear
            </button>
            <button
              onClick={handleSubmit}
              disabled={selectedSymptoms.length === 0 || isLoading}
              className="flex-1 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg shadow-sm shadow-sky-600/10 hover:shadow-md hover:shadow-sky-600/20 disabled:shadow-none transition-all cursor-pointer flex items-center justify-center gap-1.5"
              id="analyze-symptoms-btn"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze AI
                </>
              )}
            </button>
          </div>
        </div>

        {/* DIAGNOSTIC RESULTS DISPLAY */}
        <div className="lg:col-span-7">
          {isLoading && (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-sm space-y-4 flex flex-col items-center justify-center">
              <div className="h-12 w-12 rounded-2xl bg-sky-50 text-sky-500 flex items-center justify-center animate-bounce">
                <HeartPulse className="h-7 w-7 animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display font-bold text-slate-900 text-lg">Running Diagnostic Intelligence</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Parsing clinical symptoms, computing probabilities, and matching with differential diagnostics.
                </p>
              </div>
              <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 rounded-full border border-slate-200 text-slate-500 text-xs font-mono">
                <Loader2 className="h-3 w-3 animate-spin text-sky-500" />
                Querying Server AI (Model: gemini-3.5-flash)
              </div>
            </div>
          )}

          {!isLoading && !predictionResult && (
            <div className="bg-white border border-slate-200 border-dashed rounded-2xl p-12 text-center text-slate-400 space-y-3">
              <div className="h-12 w-12 rounded-full bg-slate-50 text-slate-300 flex items-center justify-center mx-auto">
                <HelpCircle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-700 text-base">Awaiting Diagnostic Input</h3>
                <p className="text-xs max-w-sm mx-auto mt-1">
                  Select your current clinical symptoms in the panel to the left and click &apos;Analyze AI&apos; to view a diagnostic decision report.
                </p>
              </div>
            </div>
          )}

          {!isLoading && predictionResult && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6" id="prediction-result-panel">
              {/* Report Header */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-5 gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="font-semibold text-slate-900 text-xs">DIAGNOSTIC REPORT</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <h3 className="font-display font-extrabold text-slate-900 text-xl sm:text-2xl tracking-tight">
                    {predictionResult.disease}
                  </h3>
                </div>

                {/* Score and Severity Badges */}
                <div className="flex items-center gap-2 sm:self-center shrink-0">
                  <div className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5 text-center">
                    <span className="block text-[9px] font-bold text-slate-400 uppercase font-mono tracking-wider">Confidence</span>
                    <span className="text-slate-900 font-extrabold text-sm">{predictionResult.confidence}%</span>
                  </div>
                  <div className={`border rounded-xl px-3 py-1.5 text-center ${getSeverityBadgeClass(predictionResult.severity)}`}>
                    <span className="block text-[9px] font-bold opacity-60 uppercase font-mono tracking-wider">Severity</span>
                    <span className="font-extrabold text-sm">{predictionResult.severity}</span>
                  </div>
                </div>
              </div>

              {/* Diagnosis Note */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Primary Recommendation
                </h4>
                <div className="bg-sky-50/40 border border-sky-100/70 rounded-xl p-4 text-slate-800 text-sm leading-relaxed">
                  {predictionResult.recommendation}
                </div>
              </div>

              {/* Differentials */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Differential Diagnosis Probability Matrix
                </h4>
                <div className="space-y-2.5">
                  {predictionResult.differentialDiagnosis && predictionResult.differentialDiagnosis.map((item: any, index: number) => (
                    <div key={index} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>{item.disease}</span>
                        <span className="font-mono text-sky-600">{item.probability}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-sky-500 to-indigo-500 h-2 rounded-full" 
                          style={{ width: `${item.probability}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Precautions */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Safety Precautions & Guidelines
                </h4>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-600 leading-relaxed">
                  {predictionResult.precautions && predictionResult.precautions.map((precaution: string, idx: number) => (
                    <li key={idx} className="flex gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100/60 items-start">
                      <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{precaution}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Urgency */}
              <div className="border-t border-slate-100 pt-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex gap-2.5 items-start text-xs">
                  <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 block">Care Urgency Indicator</span>
                    <span className="text-slate-600 leading-relaxed">{predictionResult.urgency}</span>
                  </div>
                </div>

                {/* Nearby Hospital Navigator */}
                <button
                  onClick={onNavigateToHospitals}
                  className="bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-xs font-bold px-4 py-2.5 rounded-xl border border-slate-200 transition-colors text-center shrink-0 cursor-pointer"
                  id="result-to-hospitals-btn"
                >
                  Locate Nearest Clinic &apos;&rarr;&apos;
                </button>
              </div>

              {/* Disclaimer */}
              <p className="text-[10px] text-slate-400 font-mono leading-normal border-t border-slate-100 pt-4">
                {predictionResult.disclaimer}
              </p>

              {/* Action Buttons: Save/Reset */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={handleClear}
                  className="flex-1 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-center"
                >
                  Restart Symptom Checker
                </button>
                <button
                  onClick={handleSaveReport}
                  disabled={saveStatus === 'saved' || saveStatus === 'saving'}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 hover:shadow-md disabled:bg-emerald-500 disabled:text-white transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                  id="save-report-btn"
                >
                  {saveStatus === 'saving' && (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Saving Clinical Record...
                    </>
                  )}
                  {saveStatus === 'saved' && (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Saved to Medical History!
                    </>
                  )}
                  {saveStatus === 'idle' && (
                    <>
                      Save to Medical Records
                    </>
                  )}
                  {saveStatus === 'error' && (
                    <>
                      Failed to Save. Retry?
                    </>
                  )}
                </button>
              </div>

            </div>
          )}
        </div>
      </div>

    </div>
  );
}
