import Layout from '../../components/Layout';
import Facts from '../../components/shared/Facts';
import { useAuth } from '../../context/AuthContext';

const AdminProfile = () => {
    const { user } = useAuth();

    return (
        <Layout title="Profile">
            <div className="fade-in narrow">
                <div className="page-head">
                    <div>
                        <h2 className="page-title">{user?.name}</h2>
                        <p>Admin details are set by the system configuration. Ask the IT department to change them.</p>
                    </div>
                </div>
                <Facts items={[['Email', user?.email], ['Role', 'Placement officer, admin']]} />
            </div>
        </Layout>
    );
};

export default AdminProfile;
