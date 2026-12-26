import acceptanceRates from './acceptance-rates.json';

type NewsSource = { title: string; label?: string; date?: string; month_label?: string; link?: string; link_url?: string };
type PaperDetails = { title: string; venue: string; rate?: boolean; provisional?: boolean; plural?: boolean };

// These entries identify the exact paper and track for the rates already curated for Publications.
const papers: Record<string, PaperDetails> = {
  'FedSHGM: Federated Sharpness-Aware Hierarchical Gradient Matching accepted at AAMAS 2027': { title: 'FedSHGM: Federated Sharpness-Aware Hierarchical Gradient Matching', venue: 'AAMAS 2027', rate: true },
  'Learning Subset-Shared Invariances for Domain Generalization with Mixture-of-Experts accepted at ICLR 2027': { title: 'Learning Subset-Shared Invariances for Domain Generalization with Mixture-of-Experts', venue: 'ICLR 2027', rate: true },
  'PRISM accepted at ICLR 2027': { title: 'PRISM: A Multi-Dimensional Benchmark for Evaluating LLM Peer Reviewers', venue: 'ICLR 2027', rate: true },
  'Autoscaler retraining paper accepted at AAAI 2027': { title: 'Stabilizing Autoscaler Retraining under Retry Feedback with Damping and Variance-Sized Headroom', venue: 'AAAI 2027', rate: true },
  'Privacy-Preserving Spatial Scan paper accepted at RIVF 2026': { title: 'Privacy-Preserving Spatial Scan Alert-Window Release for Prospective Infectious Disease Surveillance', venue: 'RIVF 2026' },
  'Rethinking Molecular Graph Backdoors accepted at NeurIPS 2026': { title: 'Rethinking Molecular Graph Backdoors under Chemistry-Aware Admission', venue: 'NeurIPS 2026', rate: true },
  'HERO accepted at NeurIPS 2026': { title: 'HERO: A Heterogeneity-Aware Benchmark Library for Federated Continual Learning', venue: 'NeurIPS 2026', rate: true },
  'MCP accepted at IEEE ICDM 2026': { title: 'MCP: From Context Compression to Mining for Efficient RAG-based LLM Serving', venue: 'IEEE ICDM 2026' },
  'REVA accepted at IEEE ICDM 2026': { title: 'REVA: Reusable Evidence View Aggregation for Context-Efficient RAG Serving', venue: 'IEEE ICDM 2026' },
  'GARFIELD accepted at BMVC 2026': { title: 'GARFIELD: Graph-Adaptive SSM for Explainable 3D Multi-Person WiFi Pose Estimation', venue: 'BMVC 2026', rate: true },
  'H-SFP provisionally accepted to ECCV 2026': { title: 'H-SFP: Hierarchical Federated Learning with Decoupled Split-Model Prototyping', venue: 'ECCV 2026', provisional: true },
  'WiFi-Mamba accepted to ICML 2026': { title: 'Interleaved Selective State Space Models for Efficient WiFi-Based 3D Multi-Person Pose Estimation', venue: 'ICML 2026' },
  'BackFed accepted at the ICLR 2026 Trustworthy AI Workshop': { title: 'BackFed: A Standardized and Efficient Benchmark Framework for Evaluating Backdoor Attacks in Federated Learning', venue: 'the ICLR 2026 Workshop on Principled Design for Trustworthy AI' },
  'HFedATM accepted at CVPR 2026': { title: 'HFedATM: Hierarchical Federated Domain Generalization via Optimal Transport and Regularized Mean Aggregation', venue: 'CVPR 2026', rate: true },
  'Two papers accepted to CVPR 2026 Findings': { title: 'Onboarding Without Forgetting and Memory-efficient Continual Learning with Prototypical Exemplar Condensation', venue: 'CVPR 2026 Findings', plural: true },
  'Clean-Label Physical Backdoor Attacks accepted at AAAI 2026': { title: 'Clean-Label Physical Backdoor Attacks with Data Distillation', venue: 'AAAI 2026' },
  'SC-GIR accepted at IEEE Transactions on Mobile Computing': { title: 'SC-GIR: Goal-oriented Semantic Communication via Invariant Representation Learning for Image Transmission', venue: 'IEEE Transactions on Mobile Computing' },
};

const conciseUpdates: Record<string, string> = {
  'ICML 2027 Area Chair appointment': 'Prof. Kok-Seng Wong appointed as an Area Chair for ICML 2027.',
  'NeurIPS 2026 Top Area Chair recognition': 'Prof. Kok-Seng Wong recognized as a Top Area Chair at NeurIPS 2026.',
  'ICML 2026 reviewing recognition': 'Prof. Kok-Seng Wong and Thinh Nguyen recognized as ICML 2026 Gold and Silver Reviewers, respectively.',
  'NeurIPS 2026 Area Chair service': 'Prof. Kok-Seng Wong to serve as an Area Chair for NeurIPS 2026.',
  'TrustFed: Trustworthy Federated Large Language Models': 'TrustFed: Trustworthy Federated Large Language Models project launched.',
};

export function presentNews(item: NewsSource) {
  const originalTitle = String(item.title || '').trim();
  const generic = item.label === 'Paper accepted' && originalTitle.match(/^(.*?)\s+(provisionally\s+)?accepted\s+(?:at|to)\s+(.+)$/i);
  const paper: PaperDetails | undefined = papers[originalTitle] || (generic && !/^two papers$/i.test(generic[1]) ? {
    title: generic[1].replace(/\s+paper$/i, ''), venue: generic[3], provisional: Boolean(generic[2]),
  } : undefined);
  const rate = paper && 'rate' in paper && paper.rate
    ? acceptanceRates.find((entry) => entry.venue === paper.venue && (!('title' in entry) || entry.title === paper.title))?.rate
    : undefined;
  const date = String(item.month_label || item.date || '').replace(/^([A-Za-z]+)\s+\d{1,2},\s+(\d{4})$/, '$1 $2');
  return {
    date,
    title: paper?.title || conciseUpdates[originalTitle] || originalTitle,
    link: item.link_url || item.link || '',
    prefix: paper ? (paper.plural ? 'Papers ' : 'Paper ') : '',
    suffix: paper ? ` ${paper.provisional ? 'provisionally accepted' : 'accepted'} at ${paper.venue}${rate ? ` (acceptance rate: ${rate})` : ''}.` : '',
  };
}
