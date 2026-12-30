import { useState, useEffect } from 'react';
import Layout from './Layout';
import toast from 'react-hot-toast';
import api from '../services/api';

const WEIGHTS = [
    ['keywordWeight', 'Keywords from the job'],
    ['skillsWeight', 'Skills'],
    ['experienceWeight', 'Experience'],
    ['formattingWeight', 'Resume format'],
];

const AdminATSPanel = () => {
  const [weights, setWeights] = useState({
    keywordWeight: 40,
    skillsWeight: 30,
    experienceWeight: 20,
    formattingWeight: 10
  });
  
  const [thresholdScore, setThresholdScore] = useState(60);
  const [customKeywords, setCustomKeywords] = useState('');

  // Fetch current admin settings
  useEffect(() => {
    api.get('/admin-ats/ats-settings')
      .then(res => res.data)
      .then(data => {
        if (data.weights) setWeights(data.weights);
        if (data.customKeywords) setCustomKeywords(data.customKeywords.join(', '));
        if (data.thresholdScore) setThresholdScore(data.thresholdScore);
      })
      .catch(err => console.error('Error fetching defaults:', err));
  }, []);

  const handleWeightChange = (e) => {
    setWeights({
      ...weights,
      [e.target.name]: parseInt(e.target.value) || 0
    });
  };

  const handleSave = async () => {
    const total = Object.values(weights).reduce((a, b) => a + b, 0);
    if (total !== 100) {
      toast.error(`The weights must add up to 100. They add up to ${total} now.`);
      return;
    }

    try {
      const response = await api.post('/admin-ats/ats-settings', {
        weights,
        customKeywords: customKeywords.split(',').map(s => s.trim()).filter(Boolean),
        thresholdScore
      });

      if (response.status === 200) {
        toast.success('Scoring rules saved');
      } else {
        toast.error('Could not save the scoring rules');
      }
    } catch (err) {
      console.error(err);
      toast.error('Could not save the scoring rules');
    }
  };

    const total = WEIGHTS.reduce((sum, [key]) => sum + (weights[key] || 0), 0);

    return (
        <Layout title="Resume scoring">
            <div className="fade-in narrow">
                <p className="muted mb-3">These rules decide how a resume is scored against a job.</p>

                <section>
                    <div className="section-head">
                        <h2>What counts</h2>
                        <span className={total === 100 ? 'field-ok' : 'field-error'} aria-live="polite">{total} of 100</span>
                    </div>
                    <div className="weight-bar" aria-hidden="true">
                        {WEIGHTS.map(([key]) => <span key={key} style={{ flexGrow: weights[key] || 0 }} />)}
                    </div>
                    <div className="form-row">
                        {WEIGHTS.map(([key, label], i) => (
                            <div key={key} className="form-group">
                                <label htmlFor={`w-${key}`}><span className={`weight-dot w${i}`} aria-hidden="true" />{label}</label>
                                <input id={`w-${key}`} type="number" name={key} value={weights[key]} onChange={handleWeightChange} min="0" max="100" />
                            </div>
                        ))}
                    </div>
                </section>

                <section className="form-section">
                    <h2>Extra keywords</h2>
                    <div className="form-group">
                        <label htmlFor="ats-keywords">Look for these in every resume, separated by commas</label>
                        <textarea id="ats-keywords" rows="3" value={customKeywords} onChange={(e) => setCustomKeywords(e.target.value)} placeholder="Agile, full stack, leadership" />
                    </div>
                </section>

                <section className="form-section">
                    <h2>Pass mark</h2>
                    <div className="form-group">
                        <label htmlFor="ats-threshold">A resume passes at {thresholdScore} or above</label>
                        <input id="ats-threshold" type="range" min="0" max="100" value={thresholdScore} onChange={(e) => setThresholdScore(Number(e.target.value))} />
                    </div>
                </section>

                <button type="button" onClick={handleSave} className="btn btn-primary btn-lg">Save scoring rules</button>
            </div>
        </Layout>
    );
};

export default AdminATSPanel;
