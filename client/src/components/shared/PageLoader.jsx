import Layout from '../Layout';

const PageLoader = ({ title }) => (
    <Layout title={title}>
        <div className="loading" role="status">
            <div className="spinner" />
            <span className="sr-only">Loading</span>
        </div>
    </Layout>
);

export default PageLoader;
