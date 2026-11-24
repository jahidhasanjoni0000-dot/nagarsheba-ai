import weightsData from './model_weights.json';
import type {
  DamageSeverity,
  Department,
  TrafficVolume,
  UrgencyLevel,
  ZoneCriticality,
} from '../types/complaint';

interface MlpModelWeights {
  vocab: Record<string, number>;
  idf: number[];
  categories: string[][];
  num_mean: number[];
  num_scale: number[];
  coefs: number[][][];
  intercepts: number[][];
  classes?: string[];
}

const models = weightsData as unknown as {
  priority_model: MlpModelWeights;
  dept_model: MlpModelWeights;
};

function computeTfidfVector(text: string, vocab: Record<string, number>, idf: number[]): number[] {
  const vec = new Array<number>(idf.length).fill(0);
  const tokens = (text.toLowerCase().match(/\b\w\w+\b/g) || []);
  const ngrams: string[] = [...tokens];

  for (let i = 0; i < tokens.length - 1; i++) {
    ngrams.push(`${tokens[i]} ${tokens[i + 1]}`);
  }

  for (const term of ngrams) {
    const idx = vocab[term];
    if (idx !== undefined) {
      vec[idx] += 1;
    }
  }

  let normSq = 0;
  for (let i = 0; i < vec.length; i++) {
    if (vec[i] > 0) {
      vec[i] = vec[i] * idf[i];
      normSq += vec[i] * vec[i];
    }
  }

  if (normSq > 0) {
    const norm = Math.sqrt(normSq);
    for (let i = 0; i < vec.length; i++) {
      vec[i] /= norm;
    }
  }

  return vec;
}

function buildFeatureVector(
  model: MlpModelWeights,
  description: string,
  zone: string,
  traffic: string,
  severity: string,
  reportCount: number
): number[] {
  const tfidfVec = computeTfidfVector(description, model.vocab, model.idf);

  const catInputs = [zone, traffic, severity];
  const oheVec: number[] = [];
  model.categories.forEach((cats, groupIdx) => {
    const val = catInputs[groupIdx];
    for (const c of cats) {
      oheVec.push(c === val ? 1 : 0);
    }
  });

  const scaledCount = (reportCount - model.num_mean[0]) / (model.num_scale[0] || 1);
  return [...tfidfVec, ...oheVec, scaledCount];
}

function forwardPass(model: MlpModelWeights, inputVec: number[]): number[] {
  let activation = inputVec;

  for (let layer = 0; layer < model.coefs.length; layer++) {
    const W = model.coefs[layer];
    const b = model.intercepts[layer];
    const nextSize = b.length;
    const nextAct = new Array<number>(nextSize).fill(0);
    const isHidden = layer < model.coefs.length - 1;

    for (let j = 0; j < nextSize; j++) {
      let sum = b[j];
      for (let i = 0; i < activation.length; i++) {
        sum += activation[i] * W[i][j];
      }
      nextAct[j] = isHidden ? Math.max(0, sum) : sum; // ReLU on hidden layers
    }
    activation = nextAct;
  }

  return activation;
}

export function getUrgencyAndSla(score: number): {
  urgency_level: UrgencyLevel;
  recommended_sla: string;
} {
  if (score >= 80) return { urgency_level: 'Critical', recommended_sla: 'Within 6 Hours' };
  if (score >= 60) return { urgency_level: 'High', recommended_sla: 'Within 24 Hours' };
  if (score >= 40) return { urgency_level: 'Moderate', recommended_sla: 'Within 72 Hours' };
  return { urgency_level: 'Low', recommended_sla: 'Within 7 Days' };
}

export function predictWithNeuralNetwork(params: {
  description: string;
  zone_criticality: ZoneCriticality;
  traffic_volume: TrafficVolume;
  damage_severity: DamageSeverity;
  report_count: number;
}): {
  priority_score: number;
  assigned_department: Department;
  urgency_level: UrgencyLevel;
  recommended_sla: string;
} {
  // 1. Priority Score Prediction (MLPRegressor)
  const scoreFeatures = buildFeatureVector(
    models.priority_model,
    params.description,
    params.zone_criticality,
    params.traffic_volume,
    params.damage_severity,
    params.report_count
  );
  const rawScore = forwardPass(models.priority_model, scoreFeatures)[0] ?? 55;
  const priority_score = Number(Math.max(12.0, Math.min(99.4, rawScore)).toFixed(1));

  // 2. Department Routing Prediction (MLPClassifier)
  const deptFeatures = buildFeatureVector(
    models.dept_model,
    params.description,
    params.zone_criticality,
    params.traffic_volume,
    params.damage_severity,
    params.report_count
  );
  const logits = forwardPass(models.dept_model, deptFeatures);
  const classes = models.dept_model.classes || ['WASA', 'DESCO', 'Roads & Highways', 'City Corporation'];

  let bestIdx = 0;
  for (let i = 1; i < logits.length; i++) {
    if (logits[i] > logits[bestIdx]) bestIdx = i;
  }
  const assigned_department = classes[bestIdx] as Department;
  const { urgency_level, recommended_sla } = getUrgencyAndSla(priority_score);

  return {
    priority_score,
    assigned_department,
    urgency_level,
    recommended_sla,
  };
}