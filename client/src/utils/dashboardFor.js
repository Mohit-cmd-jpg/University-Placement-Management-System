const DASHBOARDS = { admin: '/admin/dashboard', recruiter: '/recruiter/dashboard' };

/** The home page for a signed-in role. */
export const dashboardFor = (role) => DASHBOARDS[role] || '/student/dashboard';
