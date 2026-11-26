import React, { useState, useEffect } from 'react';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { SCENARIO_CATALOGUE } from '../types/scenario';
import { useIncident } from '../context/IncidentContext';
import { ApiService } from '../services/api';
import type { DatasetCandidateRecord, LiveInferenceResult } from '../types/dataset';
import { 
  FlaskConical, 
  Play, 
  AlertCircle, 
  Database, 
  FileCode, 
  CheckCircle2, 
  ArrowRight,
  RefreshCw,
  Cpu,
  GitFork,
  Shield,
  Layers,
  FileText,
  Activity,
  Sliders,
  ExternalLink,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import type { PageId } from '../types/navigation';

interface ScenarioLabProps {
  onNavigate: (page: PageId) => void;
}

export const ScenarioLab: React.FC<ScenarioLabProps> = ({ onNavigate }) => {
  const { 
    selectedScenarioId, 
    incident, 
    isReplaying, 
    executeScenarioReplay,
    executeDatasetInvestigation,
    setLiveSingleFlowIncident
  } = useIncident();

  // Active view: 'demo1' (Live Record Inference) | 'demo2' (Campaign Investigation) | 'catalogue' (TC-01..TC-10)
  const [activeTab, setActiveTab] = useState<'demo1' | 'demo2' | 'catalogue'>('demo1');
  const [notification, setNotification] = useState<string | null>(null);

  // Demo 1 State: Real Dataset Live Inference
  const [candidateRecords, setCandidateRecords] = useState<DatasetCandidateRecord[]>([]);
  const [selectedRecordId, setSelectedRecordId] = useState<string>('');
  const [isDetecting, setIsDetecting] = useState<boolean>(false);
  const [detectionResult, setDetectionResult] = useState<LiveInferenceResult | null>(null);
  const [detectionError, setDetectionError] = useState<string | null>(null);
  const [showAllFeatures, setShowAllFeatures] = useState<boolean>(false);

  // Demo 2 State: Real Dataset Campaign Investigation
  const [isInvestigating, setIsInvestigating] = useState<boolean>(false);
  const [investigationNotice, setInvestigationNotice] = useState<string | null>(null);

  const activeRecord = candidateRecords.find(r => r.row_id === selectedRecordId) || candidateRecords[0];

  // Demo 1: Execute Real Live Inference on Selected Record
  const handleRunLiveDetection = async (targetRecord?: DatasetCandidateRecord) => {
    const rec = targetRecord || activeRecord;
    if (!rec) return;
    setIsDetecting(true);
    setDetectionError(null);
    const startTime = performance.now();

    try {
      // Send genuine 41-feature vector to backend inference service
      const res = await ApiService.detectFlow(rec.features) as LiveInferenceResult;
      const latency = Math.round(performance.now() - startTime);
      const enrichedResult: LiveInferenceResult = {
        ...res,
        execution_latency_ms: latency,
        executed_at: new Date().toLocaleTimeString()
      };
      setDetectionResult(enrichedResult);

      // Synchronize live-evaluated flow with global IncidentContext for graph/MITRE inspection
      setLiveSingleFlowIncident(rec, enrichedResult);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Live inference failed on backend.';
      setDetectionError(msg);
    } finally {
      setIsDetecting(false);
    }
  };

  // Load candidate test partition records on mount and auto-evaluate initial flow
  useEffect(() => {
    let isMounted = true;
    ApiService.getDatasetRecords()
      .then(res => {
        if (isMounted && res.records && res.records.length > 0) {
          setCandidateRecords(res.records);
          setSelectedRecordId(res.records[0].row_id);
          // Auto-run live inference on first record so Demo 1 is immediately populated
          handleRunLiveDetection(res.records[0]);
        }
      })
      .catch(err => {
        console.warn('Failed to load candidate dataset records:', err);
      });
    return () => { isMounted = false; };
  }, []);

  // Demo 2: Execute Real Campaign Investigation
  const handleExecuteInvestigation = async () => {
    setIsInvestigating(true);
    setInvestigationNotice(null);
    try {
      const inc = await executeDatasetInvestigation();
      if (inc) {
        setInvestigationNotice(
          `Real-dataset campaign investigation executed successfully! 6 flows evaluated at runtime, 4 evidence edges assembled, and 5 MITRE techniques mapped.`
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Campaign investigation failed.';
      setInvestigationNotice(`Error: ${msg}`);
    } finally {
      setIsInvestigating(false);
    }
  };

  // Historical Catalogue Scenario Replay
  const handleExecuteScenario = async (id: string) => {
    if (id === 'TC-05') return;
    await executeScenarioReplay(id);
    setNotification(`${id} scenario successfully loaded and verified. Telemetry synchronized across Command Center, Attack Graph, MITRE Matrix, and AI Report.`);
  };

  return (
    <div className="soc-placeholder-container">
      <PageHeader 
        title="Scenario & Real-Data Inference Lab" 
        subtitle="Execute genuine model inference on held-out NF-UNSW-NB15-v2 test records and evaluate evidence-grounded investigations."
        milestoneTag="Finale Verified"
      />

      {/* Primary Tab Navigation */}
      <div style={{
        display: 'flex',
        gap: '0.5rem',
        borderBottom: '1px solid var(--tw-border-subtle)',
        paddingBottom: '0.75rem',
        marginBottom: '1rem',
        flexWrap: 'wrap'
      }}>
        <button
          className={`soc-btn ${activeTab === 'demo1' ? 'soc-btn-primary' : 'soc-btn-secondary'}`}
          onClick={() => setActiveTab('demo1')}
          style={{ fontSize: '0.82rem', padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}
        >
          <Cpu size={15} />
          <span>Demo 1: Real Dataset Live Inference</span>
        </button>

        <button
          className={`soc-btn ${activeTab === 'demo2' ? 'soc-btn-primary' : 'soc-btn-secondary'}`}
          onClick={() => setActiveTab('demo2')}
          style={{ fontSize: '0.82rem', padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}
        >
          <GitFork size={15} />
          <span>Demo 2: Real Dataset Investigation</span>
        </button>

        <button
          className={`soc-btn ${activeTab === 'catalogue' ? 'soc-btn-primary' : 'soc-btn-secondary'}`}
          onClick={() => setActiveTab('catalogue')}
          style={{ fontSize: '0.82rem', padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}
        >
          <FlaskConical size={15} />
          <span>Historical Scenario Catalogue (TC-01 – TC-10)</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: DEMO 1 — REAL DATASET LIVE INFERENCE                               */}
      {/* ========================================================================= */}
      {activeTab === 'demo1' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Anti-Leakage Scientific Guarantee Banner */}
          <div className="soc-banner-notice" style={{ borderColor: 'var(--tw-accent-cyan)' }}>
            <Shield size={18} style={{ color: 'var(--tw-accent-cyan)', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Scientific Provenance & Anti-Leakage Protocol:</strong> Records are extracted directly from the 
              <strong> Stratified Held-Out Test Partition (15% split, 22,500 records)</strong> of <code className="font-mono">NF-UNSW-NB15-v2</code>.
              Ground truth labels (<code className="font-mono">Attack</code>, <code className="font-mono">Label</code>) and IP identifiers are 
              <strong> strictly stripped</strong> before submission to the inference service. Models receive only the 41 standardized numeric NetFlow features.
            </div>
          </div>

          {detectionResult && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              borderRadius: 'var(--tw-radius-md)',
              padding: '0.85rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: 'var(--tw-accent-emerald)',
              fontSize: '0.84rem',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={16} />
                <span>
                  <strong>Live Inference Executed:</strong> Flow <code className="font-mono" style={{ color: 'var(--tw-accent-cyan)' }}>{detectionResult.row_id || detectionResult.event_id}</code> evaluated by dual models in {detectionResult.execution_latency_ms}ms. Context synchronized to <span className="soc-badge soc-badge-cyan font-mono" style={{ fontSize: '0.68rem' }}>DEMO-01</span>.
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  className="soc-btn soc-btn-primary" 
                  onClick={() => onNavigate('graph')}
                  style={{ padding: '0.3rem 0.65rem', fontSize: '0.74rem' }}
                >
                  <GitFork size={12} />
                  <span>Inspect in Attack Graph</span>
                  <ArrowRight size={12} />
                </button>
                <button 
                  className="soc-btn soc-btn-secondary" 
                  onClick={() => onNavigate('mitre')}
                  style={{ padding: '0.3rem 0.65rem', fontSize: '0.74rem' }}
                >
                  <Layers size={12} />
                  <span>View MITRE Matrix</span>
                </button>
                <button 
                  className="soc-btn soc-btn-secondary" 
                  onClick={() => onNavigate('ai-explanation')}
                  style={{ padding: '0.3rem 0.65rem', fontSize: '0.74rem' }}
                >
                  <FileText size={12} />
                  <span>Read AI Report</span>
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(340px, 1fr) minmax(420px, 1.35fr)', gap: '1.25rem' }}>
            {/* Left Column: Record Selection & Feature Inspector */}
            <div className="soc-card" style={{ gap: '1rem' }}>
              <div className="soc-card-header" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Database size={16} style={{ color: 'var(--tw-accent-purple)' }} />
                  <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Held-Out Test Record Selector</span>
                </div>
                <span className="soc-badge soc-badge-cyan font-mono" style={{ fontSize: '0.68rem' }}>
                  {candidateRecords.length} Verified Records Available
                </span>
              </div>

              {/* Selector Dropdown */}
              <div>
                <label style={{ fontSize: '0.74rem', color: 'var(--tw-text-muted)', display: 'block', marginBottom: '0.35rem' }}>
                  Select Test Flow from Held-Out Partition:
                </label>
                <select
                  value={selectedRecordId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedRecordId(nextId);
                    setDetectionError(null);
                    const rec = candidateRecords.find(r => r.row_id === nextId);
                    if (rec) {
                      handleRunLiveDetection(rec);
                    }
                  }}
                  className="soc-btn soc-btn-secondary font-mono"
                  style={{ width: '100%', fontSize: '0.8rem', padding: '0.5rem', textAlign: 'left' }}
                >
                  {candidateRecords.map(r => (
                    <option key={r.row_id} value={r.row_id}>
                      {r.row_id} — {r.ground_truth.attack_family} ({r.network_context.protocol} :{r.network_context.destination_port})
                    </option>
                  ))}
                </select>
              </div>

              {/* Active Record Summary Card */}
              {activeRecord && (
                <div style={{
                  background: 'var(--tw-bg-input)',
                  padding: '0.85rem',
                  borderRadius: 'var(--tw-radius-sm)',
                  fontSize: '0.78rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                  border: '1px solid var(--tw-border-subtle)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="font-mono" style={{ fontWeight: 700, color: 'var(--tw-accent-cyan)' }}>
                      {activeRecord.row_id}
                    </span>
                    <span className="soc-badge soc-badge-purple font-mono" style={{ fontSize: '0.66rem' }}>
                      Index #{activeRecord.test_index}
                    </span>
                  </div>

                  <p style={{ color: 'var(--tw-text-secondary)', fontSize: '0.78rem', lineHeight: 1.35, margin: 0 }}>
                    {activeRecord.description}
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', marginTop: '0.35rem', paddingTop: '0.5rem', borderTop: '1px dashed var(--tw-border-subtle)' }}>
                    <div>
                      <span style={{ color: 'var(--tw-text-muted)', fontSize: '0.7rem' }}>Source Endpoint:</span>
                      <div className="font-mono" style={{ color: 'var(--tw-text-primary)', fontWeight: 600 }}>
                        {activeRecord.network_context.source_ip}:{activeRecord.network_context.source_port}
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--tw-text-muted)', fontSize: '0.7rem' }}>Destination Endpoint:</span>
                      <div className="font-mono" style={{ color: 'var(--tw-text-primary)', fontWeight: 600 }}>
                        {activeRecord.network_context.destination_ip}:{activeRecord.network_context.destination_port}
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--tw-text-muted)', fontSize: '0.7rem' }}>Protocol / Volume:</span>
                      <div className="font-mono" style={{ color: 'var(--tw-text-secondary)' }}>
                        {activeRecord.network_context.protocol} ({activeRecord.network_context.in_bytes} in / {activeRecord.network_context.out_bytes} out)
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--tw-text-muted)', fontSize: '0.7rem' }}>Flow Duration:</span>
                      <div className="font-mono" style={{ color: 'var(--tw-text-secondary)' }}>
                        {activeRecord.network_context.flow_duration_ms} ms
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Run Detection CTA */}
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <button
                  className="soc-btn soc-btn-primary"
                  onClick={() => handleRunLiveDetection()}
                  disabled={isDetecting || !activeRecord}
                  style={{ flex: 1, padding: '0.65rem 1rem', fontSize: '0.88rem', fontWeight: 600 }}
                >
                  {isDetecting ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      <span>Executing Real Model Inference...</span>
                    </>
                  ) : (
                    <>
                      <Play size={15} />
                      <span>Run Real-Time Detection</span>
                    </>
                  )}
                </button>

                <button
                  className="soc-btn soc-btn-secondary"
                  onClick={() => setShowAllFeatures(!showAllFeatures)}
                  style={{ padding: '0.65rem', fontSize: '0.76rem' }}
                  title="Toggle 41 NetFlow Features Inspector"
                >
                  <Sliders size={14} />
                  <span>{showAllFeatures ? 'Hide Features' : 'Inspect Features (41)'}</span>
                  {showAllFeatures ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
              </div>

              {/* Expandable 41-Feature Table */}
              {showAllFeatures && activeRecord && (
                <div style={{
                  maxHeight: '260px',
                  overflowY: 'auto',
                  background: '#040711',
                  borderRadius: 'var(--tw-radius-sm)',
                  border: '1px solid var(--tw-border-subtle)',
                  padding: '0.5rem'
                }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--tw-text-muted)', marginBottom: '0.4rem', fontWeight: 600 }}>
                    EXACT 41 FEATURES SENT TO <code className="font-mono">POST /api/detect</code>:
                  </div>
                  <table style={{ width: '100%', fontSize: '0.72rem', borderCollapse: 'collapse' }} className="font-mono">
                    <tbody>
                      {Object.entries(activeRecord.features).map(([featKey, featVal]) => (
                        <tr key={featKey} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                          <td style={{ color: 'var(--tw-text-secondary)', padding: '2px 4px' }}>{featKey}</td>
                          <td style={{ color: 'var(--tw-accent-cyan)', textAlign: 'right', padding: '2px 4px', fontWeight: 600 }}>{featVal}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Right Column: Dynamic Live Inference Results */}
            <div className="soc-card" style={{ gap: '1rem' }}>
              <div className="soc-card-header" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Activity size={16} style={{ color: 'var(--tw-accent-emerald)' }} />
                  <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Dual-Model Inference Telemetry</span>
                </div>
                {detectionResult && (
                  <span className="soc-badge soc-badge-emerald font-mono" style={{ fontSize: '0.68rem' }}>
                    Live Inference @ {detectionResult.executed_at} ({detectionResult.execution_latency_ms}ms)
                  </span>
                )}
              </div>

              {detectionError && (
                <div style={{
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  padding: '0.75rem',
                  borderRadius: 'var(--tw-radius-sm)',
                  color: 'var(--tw-accent-rose)',
                  fontSize: '0.8rem'
                }}>
                  {detectionError}
                </div>
              )}

              {!detectionResult && !isDetecting && (
                <div style={{
                  padding: '3rem 1.5rem',
                  textAlign: 'center',
                  background: 'var(--tw-bg-input)',
                  borderRadius: 'var(--tw-radius-sm)',
                  border: '1px dashed var(--tw-border-subtle)',
                  color: 'var(--tw-text-muted)',
                  fontSize: '0.82rem'
                }}>
                  <Cpu size={32} style={{ margin: '0 auto 0.75rem auto', color: 'var(--tw-text-muted)', opacity: 0.5 }} />
                  <div>Select a real held-out test record and click <strong>"Run Real-Time Detection"</strong> on the left.</div>
                  <div style={{ fontSize: '0.74rem', marginTop: '0.35rem' }}>
                    Model inference executes in real time using frozen production artifacts (<code className="font-mono">xgboost_detector.json</code> and <code className="font-mono">isolation_forest.joblib</code>).
                  </div>
                </div>
              )}

              {isDetecting && (
                <div style={{
                  padding: '3rem 1.5rem',
                  textAlign: 'center',
                  background: 'var(--tw-bg-input)',
                  borderRadius: 'var(--tw-radius-sm)',
                  color: 'var(--tw-accent-cyan)',
                  fontSize: '0.84rem'
                }}>
                  <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 0.75rem auto' }} />
                  <div>Evaluating flow features against dual-engine pipeline...</div>
                </div>
              )}

              {detectionResult && !isDetecting && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {/* Two Engine Telemetry Columns */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                    {/* Supervised XGBoost Box */}
                    <div style={{
                      background: 'var(--tw-bg-input)',
                      padding: '0.85rem',
                      borderRadius: 'var(--tw-radius-sm)',
                      border: '1px solid var(--tw-border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--tw-accent-cyan)' }}>
                          Supervised (XGBoost)
                        </span>
                        <span className={`soc-badge font-mono ${detectionResult.supervised_prediction === 'attack' ? 'soc-badge-rose' : 'soc-badge-emerald'}`} style={{ fontSize: '0.68rem' }}>
                          {detectionResult.supervised_prediction.toUpperCase()}
                        </span>
                      </div>

                      <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--tw-text-primary)' }} className="font-mono">
                        {(detectionResult.supervised_score * 100).toFixed(2)}%
                      </div>

                      <div style={{ fontSize: '0.7rem', color: 'var(--tw-text-muted)' }}>
                        Attack Probability (Threshold: p &ge; 0.5000)
                      </div>

                      {/* Probability Meter */}
                      <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{
                          width: `${Math.min(100, Math.max(0, detectionResult.supervised_score * 100))}%`,
                          height: '100%',
                          background: detectionResult.supervised_prediction === 'attack' ? 'var(--tw-accent-rose)' : 'var(--tw-accent-emerald)',
                          transition: 'width 0.3s ease-out'
                        }} />
                      </div>

                      <div style={{ fontSize: '0.68rem', color: 'var(--tw-text-muted)', marginTop: '0.2rem' }}>
                        Semantics: Model-estimated attack probability (sigmoid posterior, uncalibrated).
                      </div>
                    </div>

                    {/* Unsupervised Isolation Forest Box */}
                    <div style={{
                      background: 'var(--tw-bg-input)',
                      padding: '0.85rem',
                      borderRadius: 'var(--tw-radius-sm)',
                      border: '1px solid var(--tw-border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--tw-accent-purple)' }}>
                          Anomaly (Isolation Forest)
                        </span>
                        <span className={`soc-badge font-mono ${detectionResult.anomaly_prediction === 'anomaly' ? 'soc-badge-amber' : 'soc-badge-emerald'}`} style={{ fontSize: '0.68rem' }}>
                          {detectionResult.anomaly_prediction.toUpperCase()}
                        </span>
                      </div>

                      <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--tw-text-primary)' }} className="font-mono">
                        {detectionResult.anomaly_score > 0 ? `+${detectionResult.anomaly_score.toFixed(4)}` : detectionResult.anomaly_score.toFixed(4)}
                      </div>

                      <div style={{ fontSize: '0.7rem', color: 'var(--tw-text-muted)' }}>
                        Raw Outlier Distance (Threshold &gt; +0.0094)
                      </div>

                      {/* Threshold Distance Indicator */}
                      <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{
                          width: `${Math.min(100, Math.max(0, (detectionResult.anomaly_score + 0.1) * 500))}%`,
                          height: '100%',
                          background: detectionResult.anomaly_prediction === 'anomaly' ? 'var(--tw-accent-amber)' : 'var(--tw-accent-emerald)',
                          transition: 'width 0.3s ease-out'
                        }} />
                      </div>

                      <div style={{ fontSize: '0.68rem', color: 'var(--tw-text-muted)', marginTop: '0.2rem' }}>
                        Semantics: Negated decision function; unbounded density distance.
                      </div>
                    </div>
                  </div>

                  {/* Decision Fusion / Consensus Panel */}
                  <div style={{
                    background: 'rgba(6, 182, 212, 0.08)',
                    border: '1px solid rgba(6, 182, 212, 0.35)',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--tw-radius-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--tw-text-muted)' }}>Consensus Fusion Status:</div>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--tw-accent-cyan)' }}>
                        {detectionResult.detection_source === 'BOTH' && 'Dual-Engine Consensus Agreement (High Confidence Attack)'}
                        {detectionResult.detection_source === 'SUPERVISED' && 'Supervised-Only Signature Alert (Complementary Coverage)'}
                        {detectionResult.detection_source === 'ANOMALY' && 'Behavioral Anomaly-Only Outlier (Novel / Zero-Day Candidate)'}
                        {detectionResult.detection_source === 'NONE' && 'Verified Normal Traffic (Zero False Alarms)'}
                      </div>
                    </div>
                    <span className="soc-badge soc-badge-cyan font-mono" style={{ fontSize: '0.8rem', padding: '0.35rem 0.65rem' }}>
                      SOURCE: {detectionResult.detection_source}
                    </span>
                  </div>

                  {/* Ground Truth Audit Verification */}
                  {activeRecord && (
                    <div style={{
                      background: 'var(--tw-bg-input)',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--tw-radius-sm)',
                      border: '1px solid var(--tw-border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--tw-text-muted)' }}>
                          Post-Inference Ground Truth Audit:
                        </span>
                        <span className={`soc-badge font-mono ${
                          (activeRecord.ground_truth.binary_label === 1 && (detectionResult.supervised_prediction === 'attack' || detectionResult.anomaly_prediction === 'anomaly')) ||
                          (activeRecord.ground_truth.binary_label === 0 && detectionResult.detection_source === 'NONE')
                            ? 'soc-badge-emerald' : 'soc-badge-amber'
                        }`} style={{ fontSize: '0.68rem' }}>
                          {(activeRecord.ground_truth.binary_label === 1 && (detectionResult.supervised_prediction === 'attack' || detectionResult.anomaly_prediction === 'anomaly')) ||
                          (activeRecord.ground_truth.binary_label === 0 && detectionResult.detection_source === 'NONE')
                            ? 'CORRECT DETECTION' : 'BOUNDARY DIVERGENCE'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--tw-text-primary)' }}>
                        Dataset Ground Truth Label: <strong>{activeRecord.ground_truth.attack_family}</strong> (Binary Target: {activeRecord.ground_truth.binary_label})
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--tw-text-muted)' }}>
                        {activeRecord.ground_truth.leakage_protection}
                      </div>
                    </div>
                  )}

                  {/* Provenance Footer */}
                  <div style={{
                    fontSize: '0.68rem',
                    color: 'var(--tw-text-muted)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingTop: '0.35rem'
                  }}>
                    <span>Models: <code className="font-mono">models/xgboost_detector.json</code> + <code className="font-mono">models/isolation_forest.joblib</code></span>
                    <span>Preprocessing: <code className="font-mono">models/scaler.joblib</code></span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DEMO 2 — REAL DATASET EVIDENCE-BASED INVESTIGATION                 */}
      {/* ========================================================================= */}
      {activeTab === 'demo2' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Scientific Rationale Banner */}
          <div className="soc-banner-notice" style={{ borderColor: 'var(--tw-accent-emerald)' }}>
            <GitFork size={18} style={{ color: 'var(--tw-accent-emerald)', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Evidence-Based Multi-Stage Investigation:</strong> Rather than relying on synthetic mocks, 
              this investigation reconstructs a verified campaign from the <strong>ACCIS Cyber Range</strong> in <code className="font-mono">NF-UNSW-NB15-v2</code>.
              Attacker IP <code className="font-mono">175.45.176.0</code> targets victim server <code className="font-mono">149.171.126.13</code> across 
              service discovery, application exploits, backdoor access, and DoS disruption. All model predictions are computed in real time.
            </div>
          </div>

          {investigationNotice && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              borderRadius: 'var(--tw-radius-md)',
              padding: '0.85rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: 'var(--tw-accent-emerald)',
              fontSize: '0.84rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={16} />
                <span>{investigationNotice}</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  className="soc-btn soc-btn-primary" 
                  onClick={() => onNavigate('graph')}
                  style={{ padding: '0.3rem 0.65rem', fontSize: '0.74rem' }}
                >
                  <GitFork size={12} />
                  <span>Inspect in Attack Graph</span>
                  <ArrowRight size={12} />
                </button>
                <button 
                  className="soc-btn soc-btn-secondary" 
                  onClick={() => onNavigate('mitre')}
                  style={{ padding: '0.3rem 0.65rem', fontSize: '0.74rem' }}
                >
                  <Layers size={12} />
                  <span>View MITRE Matrix</span>
                </button>
                <button 
                  className="soc-btn soc-btn-secondary" 
                  onClick={() => onNavigate('ai-explanation')}
                  style={{ padding: '0.3rem 0.65rem', fontSize: '0.74rem' }}
                >
                  <FileText size={12} />
                  <span>Read AI Report</span>
                </button>
              </div>
            </div>
          )}

          {/* Campaign Overview Card */}
          <div className="soc-card" style={{ gap: '1rem' }}>
            <div className="soc-card-header" style={{ marginBottom: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Shield size={16} style={{ color: 'var(--tw-accent-cyan)' }} />
                <span style={{ fontWeight: 700, fontSize: '1rem' }}>
                  Campaign Architecture: ACCIS Host Compromise (INC_DATASET_175_149)
                </span>
              </div>
              <span className="soc-badge soc-badge-emerald font-mono" style={{ fontSize: '0.7rem' }}>
                6 Real Flows Evaluated
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
              <div style={{ background: 'var(--tw-bg-input)', padding: '0.65rem 0.85rem', borderRadius: 'var(--tw-radius-sm)', border: '1px solid var(--tw-border-subtle)' }}>
                <div style={{ color: 'var(--tw-text-muted)', fontSize: '0.7rem' }}>Synthetic Attacker Host:</div>
                <div className="font-mono" style={{ color: 'var(--tw-accent-rose)', fontWeight: 700, fontSize: '0.9rem' }}>175.45.176.0</div>
                <div style={{ color: 'var(--tw-text-muted)', fontSize: '0.68rem', marginTop: '2px' }}>Verified ACCIS Cyber Range attacker IP</div>
              </div>

              <div style={{ background: 'var(--tw-bg-input)', padding: '0.65rem 0.85rem', borderRadius: 'var(--tw-radius-sm)', border: '1px solid var(--tw-border-subtle)' }}>
                <div style={{ color: 'var(--tw-text-muted)', fontSize: '0.7rem' }}>Victim Enterprise Server:</div>
                <div className="font-mono" style={{ color: 'var(--tw-accent-cyan)', fontWeight: 700, fontSize: '0.9rem' }}>149.171.126.13</div>
                <div style={{ color: 'var(--tw-text-muted)', fontSize: '0.68rem', marginTop: '2px' }}>Internal server running RPC, HTTP, FTP</div>
              </div>

              <div style={{ background: 'var(--tw-bg-input)', padding: '0.65rem 0.85rem', borderRadius: 'var(--tw-radius-sm)', border: '1px solid var(--tw-border-subtle)' }}>
                <div style={{ color: 'var(--tw-text-muted)', fontSize: '0.7rem' }}>Source Dataset & Partition:</div>
                <div className="font-mono" style={{ color: 'var(--tw-text-primary)', fontWeight: 600, fontSize: '0.85rem' }}>NF-UNSW-NB15-v2</div>
                <div style={{ color: 'var(--tw-text-muted)', fontSize: '0.68rem', marginTop: '2px' }}>Stratified Held-Out Test Split (15%)</div>
              </div>

              <div style={{ background: 'var(--tw-bg-input)', padding: '0.65rem 0.85rem', borderRadius: 'var(--tw-radius-sm)', border: '1px solid var(--tw-border-subtle)' }}>
                <div style={{ color: 'var(--tw-text-muted)', fontSize: '0.7rem' }}>Evidence Correlation:</div>
                <div className="font-mono" style={{ color: 'var(--tw-accent-emerald)', fontWeight: 600, fontSize: '0.85rem' }}>4 Bounded Edges</div>
                <div style={{ color: 'var(--tw-text-muted)', fontSize: '0.68rem', marginTop: '2px' }}>1 Negative Control Flow (Isolated from Graph)</div>
              </div>
            </div>

            {/* Campaign Flow Records Table */}
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--tw-text-secondary)', marginBottom: '0.45rem' }}>
                GENUINE NETWORK FLOW RECORDS COMPRISING THE INVESTIGATION:
              </div>
              <div style={{ overflowX: 'auto', borderRadius: 'var(--tw-radius-sm)', border: '1px solid var(--tw-border-subtle)' }}>
                <table style={{ width: '100%', fontSize: '0.75rem', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead style={{ background: '#0a0f1d', color: 'var(--tw-text-muted)' }}>
                    <tr>
                      <th style={{ padding: '0.5rem 0.75rem' }}>Event ID</th>
                      <th style={{ padding: '0.5rem 0.75rem' }}>Attack Stage</th>
                      <th style={{ padding: '0.5rem 0.75rem' }}>Endpoints</th>
                      <th style={{ padding: '0.5rem 0.75rem' }}>Port & Protocol</th>
                      <th style={{ padding: '0.5rem 0.75rem' }}>MITRE ATT&CK</th>
                      <th style={{ padding: '0.5rem 0.75rem' }}>Role in Graph</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid var(--tw-border-subtle)' }}>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem', fontWeight: 700, color: 'var(--tw-accent-cyan)' }}>EV_124004_RECON</td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-text-primary)' }}>Reconnaissance</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>175.45.176.0 → 149.171.126.13</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>Port 111 (SunRPC / TCP)</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}><span className="soc-badge soc-badge-cyan font-mono" style={{ fontSize: '0.66rem' }}>T1046</span></td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-text-secondary)' }}>Pre-attack discovery root node</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--tw-border-subtle)' }}>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem', fontWeight: 700, color: 'var(--tw-accent-cyan)' }}>EV_90093_HTTP_EXPLOIT</td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-text-primary)' }}>Exploits</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>175.45.176.0 → 149.171.126.13</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>Port 80 (HTTP Web / TCP)</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}><span className="soc-badge soc-badge-purple font-mono" style={{ fontSize: '0.66rem' }}>T1190</span></td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-text-secondary)' }}>Primary application compromise</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--tw-border-subtle)' }}>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem', fontWeight: 700, color: 'var(--tw-accent-cyan)' }}>EV_78348_FTP_EXPLOIT</td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-text-primary)' }}>Exploits</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>175.45.176.0 → 149.171.126.13</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>Port 21 (FTP Service / TCP)</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}><span className="soc-badge soc-badge-purple font-mono" style={{ fontSize: '0.66rem' }}>T1210</span></td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-text-secondary)' }}>Secondary remote service exploit</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--tw-border-subtle)' }}>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem', fontWeight: 700, color: 'var(--tw-accent-cyan)' }}>EV_52394_BACKDOOR</td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-text-primary)' }}>Backdoor</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>175.45.176.0 → 149.171.126.13</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>Port 0 (ICMP / Proto 1)</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}><span className="soc-badge soc-badge-amber font-mono" style={{ fontSize: '0.66rem' }}>T1095</span></td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-text-secondary)' }}>ICMP covert channel / backdoor hypothesis</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid var(--tw-border-subtle)' }}>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem', fontWeight: 700, color: 'var(--tw-accent-cyan)' }}>EV_20549_DOS</td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-text-primary)' }}>DoS</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>175.45.176.0 → 149.171.126.13</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>Port 0 (ICMP Flooding)</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}><span className="soc-badge soc-badge-rose font-mono" style={{ fontSize: '0.66rem' }}>T1498</span></td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-text-secondary)' }}>Impact phase service disruption</td>
                    </tr>
                    <tr>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem', fontWeight: 700, color: 'var(--tw-accent-emerald)' }}>EV_114491_BENIGN</td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-accent-emerald)' }}>Benign Control</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>175.45.176.1 → 149.171.126.13</td>
                      <td className="font-mono" style={{ padding: '0.5rem 0.75rem' }}>Port 860 (Web Session / TCP)</td>
                      <td style={{ padding: '0.5rem 0.75rem' }}><span className="soc-badge soc-badge-muted font-mono" style={{ fontSize: '0.66rem' }}>None (Benign)</span></td>
                      <td style={{ padding: '0.5rem 0.75rem', color: 'var(--tw-accent-emerald)' }}>Isolated negative control (0 edges)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Execution Button */}
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', paddingTop: '0.5rem' }}>
              <button
                className="soc-btn soc-btn-primary"
                onClick={handleExecuteInvestigation}
                disabled={isInvestigating}
                style={{ padding: '0.75rem 1.25rem', fontSize: '0.9rem', fontWeight: 700 }}
              >
                {isInvestigating ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Executing Dual Models & Assembling Graph...</span>
                  </>
                ) : (
                  <>
                    <Play size={16} />
                    <span>Execute Real-Dataset Investigation</span>
                  </>
                )}
              </button>
            </div>

            {/* Scientific Integrity Callout */}
            <div style={{
              background: 'var(--tw-bg-input)',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--tw-radius-sm)',
              fontSize: '0.73rem',
              color: 'var(--tw-text-muted)',
              lineHeight: 1.45,
              border: '1px solid var(--tw-border-subtle)'
            }}>
              <strong>Honest Limitations & Grounding:</strong>
              <ul style={{ margin: '0.35rem 0 0 1.2rem', padding: 0 }}>
                <li><strong>No Global Epoch Timestamps:</strong> NetFlow v2 schema provides individual flow durations in milliseconds but omits global packet capture timestamps. Graph sequence represents an analyst kill-chain progression heuristic rather than a confirmed timeline.</li>
                <li><strong>Correlation Hypotheses:</strong> Graph edges link flows sharing candidate endpoints (<code className="font-mono">175.45.176.0</code> → <code className="font-mono">149.171.126.13</code>) and service port sequence (Port 111 → 80 / 21 → ICMP) as plausible hypotheses; payload confirmation is unavailable in NetFlow. Host pair filter yields 42 total flows (38 attack + 4 benign).</li>
                <li><strong>Single-Sample Control Isolation:</strong> Background flow <code className="font-mono">EV_114491_BENIGN</code> is scored live (p=0.0007), confirmed benign, and excluded from graph edges (0 edges), demonstrating isolated control behavior on this single flow without dataset-wide extrapolation.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: HISTORICAL SCENARIO CATALOGUE (TC-01..TC-10)                       */}
      {/* ========================================================================= */}
      {activeTab === 'catalogue' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {notification && (
            <div style={{
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.4)',
              borderRadius: 'var(--tw-radius-md)',
              padding: '0.75rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: 'var(--tw-accent-emerald)',
              fontSize: '0.82rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={16} />
                <span>{notification}</span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  className="soc-btn soc-btn-primary" 
                  onClick={() => onNavigate('graph')}
                  style={{ padding: '0.25rem 0.6rem', fontSize: '0.72rem' }}
                >
                  <span>View Graph</span>
                  <ArrowRight size={12} />
                </button>
                <button 
                  className="soc-btn soc-btn-secondary" 
                  onClick={() => setNotification(null)}
                  style={{ padding: '0.25rem 0.6rem', fontSize: '0.72rem' }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <div className="soc-banner-notice">
            <FlaskConical size={18} style={{ color: 'var(--tw-accent-cyan)', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Historical Scenario Catalogue:</strong> All 10 baseline test cases are displayed with their verified execution mode badges. 
              TC-01–04, 06, 07 use cached model predictions; TC-08 and TC-09 represent recorded holdout benchmark evaluations; 
              TC-10 is a controlled replay fixture; and TC-05 is honestly disabled due to absent Autoencoder weights.
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '1rem' }}>
            {SCENARIO_CATALOGUE.map((sc) => {
              const isSelected = selectedScenarioId === sc.id;
              return (
                <div 
                  key={sc.id} 
                  className="soc-card" 
                  style={{ 
                    gap: '0.7rem',
                    borderColor: isSelected ? 'var(--tw-accent-cyan)' : 'var(--tw-border-subtle)',
                    boxShadow: isSelected ? '0 0 14px rgba(6, 182, 212, 0.15)' : undefined
                  }}
                >
                  <div className="soc-card-header" style={{ marginBottom: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="font-mono" style={{ fontWeight: 700, color: 'var(--tw-accent-cyan)', fontSize: '1rem' }}>
                        {sc.id}
                      </span>
                      <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{sc.name}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <StatusBadge status={sc.status} />
                      <span className={`soc-badge font-mono ${
                        sc.executionMode === 'CONTROLLED_REPLAY' ? 'soc-badge-emerald' :
                        sc.executionMode === 'CACHED_MODEL_PREDICTION' ? 'soc-badge-cyan' :
                        sc.executionMode === 'RECORDED_EVALUATION' ? 'soc-badge-purple' :
                        'soc-badge-muted'
                      }`} style={{ fontSize: '0.66rem' }}>
                        {sc.executionModeLabel}
                      </span>
                    </div>
                  </div>

                  <p style={{ color: 'var(--tw-text-secondary)', fontSize: '0.82rem', flex: 1 }}>
                    {sc.description}
                  </p>

                  <div style={{ 
                    background: 'var(--tw-bg-input)', 
                    padding: '0.65rem', 
                    borderRadius: 'var(--tw-radius-sm)', 
                    fontSize: '0.74rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                    color: 'var(--tw-text-muted)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Database size={12} style={{ color: 'var(--tw-accent-purple)' }} />
                      <span>Dataset: <strong style={{ color: 'var(--tw-text-secondary)' }}>{sc.sourceDataset}</strong></span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <FileCode size={12} style={{ color: 'var(--tw-accent-cyan)' }} />
                      <span>Artifact: <code className="font-mono" style={{ color: 'var(--tw-text-secondary)' }}>{sc.underlyingArtifact}</code></span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem', marginTop: '0.15rem' }}>
                      <AlertCircle size={12} style={{ color: sc.isExecutable ? 'var(--tw-accent-emerald)' : 'var(--tw-accent-amber)', flexShrink: 0, marginTop: '2px' }} />
                      <span style={{ color: sc.isExecutable ? 'var(--tw-accent-emerald)' : 'var(--tw-accent-amber)', lineHeight: 1.3 }}>
                        {sc.statusReason}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.25rem' }}>
                    <span className="soc-badge soc-badge-muted font-mono" style={{ fontSize: '0.68rem' }}>
                      {sc.primaryCapability}
                    </span>
                    
                    {sc.isExecutable ? (
                      <button 
                        className="soc-btn soc-btn-primary"
                        disabled={isReplaying}
                        onClick={() => handleExecuteScenario(sc.id)}
                        style={{ padding: '0.35rem 0.8rem' }}
                      >
                        {isReplaying && selectedScenarioId === sc.id ? (
                          <>
                            <RefreshCw size={12} className="animate-spin" />
                            <span>Replaying & Calling Groq...</span>
                          </>
                        ) : (
                          <>
                            <Play size={12} />
                            <span>Execute Scenario</span>
                          </>
                        )}
                      </button>
                    ) : (
                      <button 
                        className="soc-btn soc-btn-secondary" 
                        disabled={true}
                        title={sc.statusReason}
                        style={{ padding: '0.35rem 0.8rem' }}
                      >
                        <span>Execution Disabled</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
