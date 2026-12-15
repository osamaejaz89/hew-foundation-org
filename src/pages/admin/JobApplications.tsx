/**
 * Legacy route: /admin/job-applications
 * Redirects to the unified Jobs page (Applications tab).
 */
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AdminJobApplications = () => {
  const navigate = useNavigate();

  useEffect(() => {
    navigate('/jobs?tab=applications', { replace: true });
  }, [navigate]);

  return null;
};

export default AdminJobApplications;
