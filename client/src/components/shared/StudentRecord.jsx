import { FiExternalLink } from 'react-icons/fi';
import { FILE_BASE_URL } from '../../services/api';
import Facts from './Facts';

/** Academic and professional details of a student, as recruiters and admins see them. */
const StudentRecord = ({ student }) => {
    const sp = student?.studentProfile || {};
    const links = [
        ['Resume', sp.resumeUrl && `${FILE_BASE_URL}${sp.resumeUrl}`],
        ['LinkedIn', sp.linkedIn],
        ['GitHub', sp.github],
        ['Portfolio', sp.portfolio],
    ].filter(([, href]) => href);

    return (
        <>
            <Facts items={[
                ['Email', student?.email && <a href={`mailto:${student.email}`}>{student.email}</a>],
                ['Mobile', sp.phone && `${sp.phoneCountryCode || '+91'} ${sp.phone}`],
                ['Roll number', sp.rollNumber],
                ['Department', sp.department],
                ['Batch', sp.batch],
                ['CGPA', sp.cgpa],
                ['10th', sp.tenthPercentage && `${sp.tenthPercentage}%`],
                ['12th', sp.twelfthPercentage && `${sp.twelfthPercentage}%`],
                ['Gender', sp.gender],
                ['Address', sp.address],
            ]} />
            {links.length > 0 && (
                <div className="tags detail">
                    {links.map(([label, href]) => (
                        <a key={label} href={href} target="_blank" rel="noreferrer" className="btn btn-sm">{label} <FiExternalLink aria-hidden="true" /></a>
                    ))}
                </div>
            )}
            {sp.skills?.length > 0 && (
                <section className="detail">
                    <h3>Skills</h3>
                    <div className="tags">{sp.skills.map((s) => <span key={s} className="skill-tag">{s}</span>)}</div>
                </section>
            )}
            {sp.experience?.length > 0 && (
                <section className="detail">
                    <h3>Work experience</h3>
                    {sp.experience.map((exp, i) => (
                        <div key={i} className="record">
                            <strong>{exp.title}</strong>
                            <span className="muted">{[exp.company, exp.duration].filter(Boolean).join(', ')}</span>
                            {exp.description && <p>{exp.description}</p>}
                        </div>
                    ))}
                </section>
            )}
            {sp.projects?.length > 0 && (
                <section className="detail">
                    <h3>Projects</h3>
                    {sp.projects.map((proj, i) => (
                        <div key={i} className="record">
                            <strong>{proj.title}</strong>
                            {proj.link && <a href={proj.link} target="_blank" rel="noreferrer">Open project <FiExternalLink aria-hidden="true" /></a>}
                            {proj.description && <p>{proj.description}</p>}
                        </div>
                    ))}
                </section>
            )}
            {sp.certificates?.length > 0 && (
                <section className="detail">
                    <h3>Certificates</h3>
                    <ul>{sp.certificates.map((cert, i) => <li key={i}>{cert}</li>)}</ul>
                </section>
            )}
        </>
    );
};

export default StudentRecord;
