import CountUp from './motion/CountUp';
import ScoreLine from './motion/ScoreLine';

const ATSScoreCard = ({ result }) => {
    if (!result) return null;

    const { atsScore, keywordMatch, skillsMatch, experienceMatch, relevanceScore, formattingScore, missingKeywords = [], suggestions = [] } = result;
    const parts = [
        ['Keywords', keywordMatch],
        ['Skills', skillsMatch],
        ['Experience', experienceMatch],
        ['Role relevance', relevanceScore],
        ['Formatting', formattingScore],
    ].filter(([, score]) => score !== undefined && score !== null);

    return (
        <div className="ats">
            <div className="ats-score">
                <div className="big-score"><CountUp value={atsScore} /><small> of 100</small></div>
                <p className="muted">Resume match with this job</p>
            </div>
            <div className="ats-parts">
                {parts.map(([label, score], i) => <ScoreLine key={label} label={label} score={score} max={100} delay={i * 0.07} />)}
            </div>
            <section>
                <h4>Missing keywords</h4>
                {missingKeywords.length > 0
                    ? <div className="tags">{missingKeywords.map((kw, i) => <span key={i} className="badge badge-warning">{kw}</span>)}</div>
                    : <p>None. The resume covers the main keywords.</p>}
            </section>
            <section>
                <h4>Suggestions</h4>
                {suggestions.length > 0
                    ? <ul>{suggestions.map((s, i) => <li key={i}>{s}</li>)}</ul>
                    : <p>No changes suggested for this role.</p>}
            </section>
        </div>
    );
};

export default ATSScoreCard;
