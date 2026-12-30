import { useState, useEffect } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { FiCheck } from 'react-icons/fi';
import Layout from '../../components/Layout';
import CountUp from '../../components/motion/CountUp';
import Modal from '../../components/shared/Modal';
import PageLoader from '../../components/shared/PageLoader';
import StatusBadge from '../../components/shared/StatusBadge';
import { adminAPI, studentAPI, jobAPI, applicationAPI } from '../../services/api';
import toast from 'react-hot-toast';

const STATUS_ORDER = ['applied', 'shortlisted', 'interview', 'selected', 'rejected'];
const formatDate = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** One labelled bar. `back` draws a paler bar behind it for a total. */
const BarRow = ({ label, value, width, back, delay = 0 }) => {
    const grow = (to) => ({ initial: { width: 0 }, whileInView: { width: `${to}%` }, viewport: { once: true }, transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] } });
    return (
        <div className="bar-row">
            <div><span>{label}</span><strong>{value}</strong></div>
            <div className="meter" aria-hidden="true">
                {back !== undefined && <motion.span className="back" {...grow(back)} />}
                <motion.span {...grow(width)} />
            </div>
        </div>
    );
};

/** Columns for each list that opens from the totals. */
const VIEWS = {
    students: {
        head: ['Name', 'Email', 'Department', 'CGPA', 'Status'],
        row: (s) => [<strong key="n">{s.name}</strong>, s.email, s.studentProfile?.department, s.studentProfile?.cgpa, <StatusBadge key="s" status={s.studentProfile?.isPlaced ? 'placed' : 'unplaced'}>{s.studentProfile?.isPlaced ? 'Placed' : 'Not placed'}</StatusBadge>],
    },
    jobs: {
        head: ['Job', 'Company', 'Posted by', 'Salary', 'Status'],
        row: (j) => [<strong key="n">{j.title}</strong>, j.company, j.postedBy?.name, j.salary && `₹ ${j.salary}`, <StatusBadge key="s" status={j.status} />],
    },
    applications: {
        head: ['Student', 'Job', 'Company', 'Applied', 'Status'],
        row: (a) => [<strong key="n">{a.student?.name || 'Student removed'}</strong>, a.job?.title || 'Job removed', a.job?.company, formatDate(a.appliedAt), <StatusBadge key="s" status={a.status} />],
    },
};

const AdminReports = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedView, setSelectedView] = useState(null);
    const [viewData, setViewData] = useState([]);
    const [viewTitle, setViewTitle] = useState('');
    const [viewLoading, setViewLoading] = useState(false);
    
    // Export modal state
    const [showExportModal, setShowExportModal] = useState(false);
    const [selectedDataTypes, setSelectedDataTypes] = useState({
        students: true,
        placements: true,
        recruiters: true,
        jobs: false,
        applications: false,
        drives: false,
        announcements: false
    });
    const [exporting, setExporting] = useState(false);

    useEffect(() => { adminAPI.getReports().then(res => setData(res.data)).catch((error) => console.error(error)).finally(() => setLoading(false)); }, []);

    const openView = async (view, title, load) => {
        setViewData([]);
        setViewTitle(title);
        setSelectedView(view);
        setViewLoading(true);
        try {
            setViewData(await load());
        } catch (error) {
            console.error(error);
            toast.error('Could not load the list');
            setSelectedView(null);
        } finally {
            setViewLoading(false);
        }
    };

    const loadStudents = async () => (await studentAPI.getAll()).data;
    const handleViewTotalStudents = () => openView('students', 'All students', loadStudents);
    const handleViewPlacedStudents = () => openView('students', 'Placed students', async () => (await loadStudents()).filter(s => s.studentProfile?.isPlaced));
    const handleViewUnplacedStudents = () => openView('students', 'Not placed yet', async () => (await loadStudents()).filter(s => !s.studentProfile?.isPlaced));
    const handleViewActiveJobs = () => openView('jobs', 'Live jobs', async () => (await jobAPI.getAll()).data.filter(j => j.status === 'approved'));
    const handleViewApplications = () => openView('applications', 'All applications', async () => (await applicationAPI.getAll()).data);

    const handleDataTypeToggle = (type) => {
        setSelectedDataTypes(prev => ({ ...prev, [type]: !prev[type] }));
    };

    const handleRawExport = async () => {
        try {
            setExporting(true);
            const selectedTypes = Object.keys(selectedDataTypes).filter(k => selectedDataTypes[k]).join(',');
            if (!selectedTypes) {
                toast.error('Please select at least one data type to export');
                return;
            }

            // Fetch with proper authentication header
            const response = await fetch(`/api/admin/export/raw?dataTypes=${selectedTypes}&format=json`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (!response.ok) {
                if (response.status === 401) {
                    toast.error('Session expired. Please login again.');
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    window.location.href = '/login';
                    return;
                }
                const errorData = await response.json();
                throw new Error(errorData.error || `HTTP ${response.status}`);
            }

            // Get the blob and download it
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = `raw_export_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
            
            toast.success('Export downloaded');
            setShowExportModal(false);
        } catch (error) {
            console.error('Export error:', error);
            toast.error('Export failed: ' + error.message);
        } finally {
            setExporting(false);
        }
    };

    const exportToCSV = () => {
        if (!data) return;

        const lines = [];
        const escapeCSV = (str) => {
            if (!str) return '';
            if (typeof str !== 'string') str = String(str);
            return str.includes(',') || str.includes('"') || str.includes('\n') 
                ? `"${str.replace(/"/g, '""')}"` 
                : `"${str}"`;
        };

        // ===== EXECUTIVE SUMMARY =====
        lines.push('PLACEMENT ANALYTICS REPORT');
        lines.push(`Generated: ${new Date().toLocaleString()}`);
        lines.push('');
        
        lines.push('EXECUTIVE SUMMARY');
        lines.push('Metric,Value,Target,Status');
        const placementRate = ((data.overview.placedStudents / Math.max(data.overview.totalStudents, 1)) * 100).toFixed(2);
        lines.push(`Overall Placement Rate,${placementRate}%,80%,${placementRate >= 80 ? 'Good' : 'Needs Improvement'}`);
        lines.push(`Total Students,${data.overview.totalStudents},N/A,N/A`);
        lines.push(`Placed Students,${data.overview.placedStudents},N/A,N/A`);
        lines.push(`Unplaced Students,${data.overview.unplacedStudents},N/A,N/A`);
        lines.push(`Verified Students,${data.overview.verifiedStudents},N/A,N/A`);
        lines.push(`Total Recruiters,${data.overview.totalRecruiters},N/A,N/A`);
        lines.push(`Active Jobs,${data.overview.approvedJobs},N/A,N/A`);
        lines.push(`Total Applications,${data.overview.totalApplications},N/A,N/A`);
        lines.push('');

        // ===== BRANCH-WISE PLACEMENT ANALYSIS =====
        lines.push('DEPARTMENT-WISE PLACEMENT ANALYSIS');
        lines.push('Department,Total Students,Placed,Unplaced,Placement Rate (%),Performance');
        (data.branchStats || []).forEach(b => {
            const rate = ((b.placed / Math.max(b.total, 1)) * 100).toFixed(1);
            let performance = 'Excellent';
            if (rate < 60) performance = 'Poor';
            else if (rate < 70) performance = 'Below Average';
            else if (rate < 80) performance = 'Average';
            else if (rate < 90) performance = 'Good';
            
            lines.push(`${b._id || 'N/A'},${b.total},${b.placed},${b.total - b.placed},${rate},${performance}`);
        });
        lines.push('');

        // ===== HIGH PERFORMING STUDENTS =====
        lines.push('TOP PERFORMERS (CGPA >= 8.0)');
        lines.push('Name,Email,Department,CGPA,Status,Company,Applications');
        const topStudents = (data.studentDetails || [])
            .filter(s => (s.studentProfile?.cgpa || 0) >= 8.0)
            .sort((a, b) => (b.studentProfile?.cgpa || 0) - (a.studentProfile?.cgpa || 0))
            .slice(0, 10);
        topStudents.forEach(s => {
            lines.push(`${escapeCSV(s.name)},${escapeCSV(s.email)},${escapeCSV(s.studentProfile?.department || 'N/A')},${(s.studentProfile?.cgpa || 0).toFixed(2)},${s.status},${escapeCSV(s.placedAt || 'N/A')},${s.applicationCount || 0}`);
        });
        lines.push('');

        // ===== AT-RISK STUDENTS (Unplaced with low applications) =====
        lines.push('AT-RISK STUDENTS (Unplaced with Low Activity)');
        lines.push('Name,Email,Department,CGPA,Applications Sent,Recommendation');
        const atRiskStudents = (data.studentDetails || [])
            .filter(s => !s.studentProfile?.isPlaced && (s.applicationCount || 0) < 5)
            .sort((a, b) => (a.applicationCount || 0) - (b.applicationCount || 0))
            .slice(0, 10);
        atRiskStudents.forEach(s => {
            const recommendation = (s.applicationCount || 0) === 0 ? 'Urgent: No applications' : 'Low engagement - encourage more applications';
            lines.push(`${escapeCSV(s.name)},${escapeCSV(s.email)},${escapeCSV(s.studentProfile?.department || 'N/A')},${(s.studentProfile?.cgpa || 0).toFixed(2)},${s.applicationCount || 0},${recommendation}`);
        });
        lines.push('');

        // ===== TOP HIRING COMPANIES =====
        lines.push('TOP RECRUITING COMPANIES');
        lines.push('Company,Students Hired,Hiring Rate (%)');
        const totalPlaced = data.overview.placedStudents || 1;
        (data.companyStats || []).slice(0, 15).forEach(c => {
            const rate = ((c.count / totalPlaced) * 100).toFixed(1);
            lines.push(`${escapeCSV(c._id || 'Standard Hire')},${c.count},${rate}`);
        });
        lines.push('');

        // ===== TOP PERFORMING RECRUITERS =====
        lines.push('TOP PERFORMING RECRUITERS');
        lines.push('Recruiter Name,Company,Jobs Posted,Successful Hires,Conversion Rate (%)');
        const topRecruiters = (data.recruiterDetails || [])
            .filter(r => r.jobsPosted > 0)
            .map(r => ({
                ...r,
                conversionRate: ((r.totalHires / Math.max(r.jobsPosted, 1)) * 100).toFixed(1)
            }))
            .sort((a, b) => parseFloat(b.conversionRate) - parseFloat(a.conversionRate))
            .slice(0, 10);
        topRecruiters.forEach(r => {
            lines.push(`${escapeCSV(r.name)},${escapeCSV(r.company || 'N/A')},${r.jobsPosted},${r.totalHires},${r.conversionRate}`);
        });
        lines.push('');

        // ===== APPLICATION FUNNEL ANALYSIS =====
        lines.push('APPLICATION STATUS BREAKDOWN');
        lines.push('Status,Count,Percentage (%)');
        const totalApps = data.overview.totalApplications || 1;
        (data.applicationStats || []).forEach(s => {
            const percent = ((s.count / totalApps) * 100).toFixed(1);
            lines.push(`${escapeCSV(s._id || 'Unknown')},${s.count},${percent}`);
        });
        lines.push('');

        // ===== JOB MARKET INSIGHTS =====
        lines.push('JOB MARKET INSIGHTS');
        lines.push('Metric,Count');
        lines.push(`Total Jobs Posted,${data.overview.totalJobs}`);
        lines.push(`Approved Jobs,${data.overview.approvedJobs}`);
        lines.push(`Pending Jobs,${data.overview.pendingJobs}`);
        const avgJobsPerRecruiter = (data.overview.totalJobs / Math.max(data.overview.totalRecruiters, 1)).toFixed(2);
        lines.push(`Avg Jobs per Recruiter,${avgJobsPerRecruiter}`);
        const appsPerJob = (data.overview.totalApplications / Math.max(data.overview.totalJobs, 1)).toFixed(2);
        lines.push(`Avg Applications per Job,${appsPerJob}`);
        lines.push('');

        // ===== KEY RECOMMENDATIONS =====
        lines.push('KEY RECOMMENDATIONS & INSIGHTS');
        lines.push('Finding,Impact,Action Item');
        
        // Recommendation 1: Department Performance
        const lowestDept = (data.branchStats || []).reduce((a, b) => 
            ((a.placed / Math.max(a.total, 1)) < (b.placed / Math.max(b.total, 1)) ? a : b)
        , data.branchStats?.[0] || {});
        if (lowestDept._id) {
            lines.push(`${lowestDept._id} has lowest placement rate,High,Focus on skill development and mock interviews`);
        }
        
        // Recommendation 2: Unplaced Students
        lines.push(`${data.overview.unplacedStudents} unplaced students remaining,High,Intensive career counseling and additional job drives`);
        
        // Recommendation 3: Job Market
        if (data.overview.approvedJobs === 0) {
            lines.push(`No approved jobs available,Critical,Reach out to recruiters and organize placement drives`);
        } else {
            lines.push(`Competition ratio: ${(data.overview.totalApplications / Math.max(data.overview.approvedJobs, 1)).toFixed(1)}:1 (Apps per Job),Medium,Encourage quality over quantity in applications`);
        }
        
        // Recommendation 4: Recruiter Engagement
        const inactiveRecruiters = (data.recruiterDetails || []).filter(r => r.jobsPosted === 0).length;
        if (inactiveRecruiters > 0) {
            lines.push(`${inactiveRecruiters} inactive recruiters,Medium,Follow up and encourage job postings`);
        }

        // Create CSV file
        const csvContent = "data:text/csv;charset=utf-8," + lines.map(line => {
            // Escape lines that contain special characters
            if (line.includes(',') && !line.startsWith('"')) {
                return line;
            }
            return line;
        }).join("\n");
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `placement_analytics_${new Date().toLocaleDateString().replace(/\//g, '-')}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        toast.success('Report downloaded');
    };

    if (loading) return <PageLoader title="Reports" />;
    if (!data) return <Layout title="Reports"><div className="empty-state"><h3>Could not load the reports</h3><button type="button" className="btn mt-2" onClick={() => window.location.reload()}>Try again</button></div></Layout>;

    const { overview } = data;
    const branches = data.branchStats || [];
    const companies = (data.companyStats || []).slice(0, 5);
    const stages = [...(data.applicationStats || [])].sort((a, b) => STATUS_ORDER.indexOf(a._id) - STATUS_ORDER.indexOf(b._id));
    const maxBranch = Math.max(...branches.map(b => b.total), 1);
    const maxCompany = Math.max(...companies.map(c => c.count), 1);
    const maxStage = Math.max(...stages.map(s => s.count), 1);
    const placedShare = Math.round((overview.placedStudents / Math.max(overview.totalStudents, 1)) * 100);
    const totals = [
        [handleViewTotalStudents, overview.totalStudents, 'Students'],
        [handleViewPlacedStudents, overview.placedStudents, 'Placed'],
        [handleViewUnplacedStudents, overview.unplacedStudents, 'Not placed yet'],
        [handleViewActiveJobs, overview.approvedJobs, 'Live jobs'],
        [handleViewApplications, overview.totalApplications, 'Applications'],
    ];
    const view = VIEWS[selectedView];

    return (
        <Layout title="Reports">
            <div className="fade-in">
                <div className="toolbar">
                    <h2 className="page-title"><CountUp value={placedShare} />% of students are placed</h2>
                    <div className="row-actions">
                        <button type="button" className="btn btn-sm" onClick={() => setShowExportModal(true)}>Export raw data</button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={exportToCSV}>Download report (CSV)</button>
                    </div>
                </div>

                <div className="stats-grid">
                    {totals.map(([open, value, label]) => (
                        <button key={label} type="button" className="stat-card" onClick={open}>
                            <div className="stat-info"><h3><CountUp value={value || 0} /></h3><p>{label}</p></div>
                        </button>
                    ))}
                </div>

                <div className="report-grid">
                    <section>
                        <h2>Placed by department</h2>
                        <div className="legend"><span>Placed</span><span className="back">All students</span></div>
                        {branches.length === 0 && <p className="muted">No students yet.</p>}
                        {branches.map((b, i) => (
                            <BarRow key={b._id || i} label={b._id || 'Department not given'} value={`${b.placed} of ${b.total}`} back={(b.total / maxBranch) * 100} width={(b.placed / maxBranch) * 100} delay={i * 0.05} />
                        ))}
                    </section>
                    <section>
                        <h2>Applications by stage</h2>
                        {stages.length === 0 && <p className="muted">No applications yet.</p>}
                        {stages.map((s, i) => (
                            <BarRow key={s._id || i} label={s._id ? s._id.charAt(0).toUpperCase() + s._id.slice(1) : 'Unknown'} value={s.count} width={(s.count / maxStage) * 100} delay={i * 0.05} />
                        ))}
                    </section>
                    <section>
                        <h2>Companies hiring most</h2>
                        {companies.length === 0 && <p className="muted">No one has been hired yet.</p>}
                        {companies.map((c, i) => (
                            <BarRow key={c._id || i} label={c._id || 'Company not given'} value={`${c.count} hired`} width={(c.count / maxCompany) * 100} delay={i * 0.05} />
                        ))}
                    </section>
                </div>
            </div>

            {view && (
                <Modal wide title={viewTitle} subtitle={viewLoading ? 'Loading' : `${viewData.length} in total`} onClose={() => setSelectedView(null)}>
                    {viewLoading ? (
                        <div className="stack">{[0, 1, 2, 3].map((n) => <div key={n} className="skeleton" style={{ height: 44 }} />)}</div>
                    ) : viewData.length === 0 ? <p className="muted">Nothing to show yet.</p> : (
                        <div className="table-container">
                            <table className="responsive-table">
                                <thead><tr>{view.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
                                <tbody>
                                    {viewData.map((item, idx) => (
                                        <tr key={item._id || idx}>
                                            {view.row(item).map((cell, c) => <td key={view.head[c]} data-label={view.head[c]}>{cell || <span className="muted">Not given</span>}</td>)}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Modal>
            )}

            {showExportModal && (
                <Modal
                    title="Export raw data"
                    subtitle="Downloads the full database records as one JSON file."
                    onClose={() => setShowExportModal(false)}
                    locked={exporting}
                    actions={(
                        <>
                            <button type="button" className="btn" onClick={() => setShowExportModal(false)} disabled={exporting}>Cancel</button>
                            <button type="button" className="btn btn-primary" onClick={handleRawExport} disabled={exporting || Object.values(selectedDataTypes).every(v => !v)}>{exporting ? 'Exporting...' : 'Download JSON'}</button>
                        </>
                    )}
                >
                    <fieldset disabled={exporting}>
                        <legend>What to include</legend>
                        <div className="choice-row">
                            {Object.keys(selectedDataTypes).map((type) => (
                                <button key={type} type="button" className="choice" aria-pressed={selectedDataTypes[type]} onClick={() => handleDataTypeToggle(type)}>
                                    {selectedDataTypes[type] && <FiCheck aria-hidden="true" />} {type.charAt(0).toUpperCase() + type.slice(1)}
                                </button>
                            ))}
                        </div>
                    </fieldset>
                </Modal>
            )}
        </Layout>
    );
};

export default AdminReports;
