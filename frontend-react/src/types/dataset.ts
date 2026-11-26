export interface DatasetNetworkContext {
  source_ip: string;
  destination_ip: string;
  source_port: number;
  destination_port: number;
  protocol: string;
  flow_duration_ms: number;
  in_bytes: number;
  out_bytes: number;
}

export interface DatasetGroundTruth {
  attack_family: string;
  binary_label: number;
  leakage_protection: string;
}

export interface DatasetCandidateRecord {
  row_id: string;
  test_index: number;
  dataset_name: string;
  split_provenance: string;
  description: string;
  network_context: DatasetNetworkContext;
  ground_truth: DatasetGroundTruth;
  features: Record<string, number>;
}

export interface DatasetRecordsResponse {
  dataset: string;
  count: number;
  records: DatasetCandidateRecord[];
}

export interface LiveInferenceResult {
  event_id: string;
  supervised_prediction: 'attack' | 'benign';
  supervised_score: number;
  anomaly_prediction: 'anomaly' | 'normal';
  anomaly_score: number;
  detection_source: 'SUPERVISED' | 'ANOMALY' | 'BOTH' | 'NONE';
  execution_latency_ms?: number;
  executed_at?: string;
  row_id?: string;
}
