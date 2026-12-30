/** Router state that tells the preparation pages which job to practise for. */
export const prepStateFor = (job) => ({
    jobPrep: {
        title: job.title,
        company: job.company,
        description: job.description,
        skills: job.eligibility?.skills || job.searchKeywords || [job.title],
    },
});
