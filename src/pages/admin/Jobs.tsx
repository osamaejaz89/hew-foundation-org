import React, { useMemo, useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Grid,
  Button,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormHelperText,
  Stack,
  Alert,
  CircularProgress,
  Avatar,
  Skeleton,
  Tabs,
  Tab,
  Tooltip,
  Divider,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  Work as WorkIcon,
  CheckCircleOutlined as ActiveIcon,
  PeopleOutlined as PeopleIcon,
  Bookmark as FeaturedIcon,
  Refresh as RefreshIcon,
  Visibility as VisibilityIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import {
  getJobs,
  updateJobStatus,
  toggleJobFeature,
  createJob,
  getJobApplications,
  getJobApplicationDetails,
  updateJobApplicationStatus,
  downloadJobApplicationResume,
  getJobApplicationStatistics,
  Job,
  JobApplication,
} from '../../services/adminService';
import { useNavigate, useSearchParams } from 'react-router-dom';

// ─── Design tokens (identical to Scholarships) ───────────────────────────────

const COLORS = {
  pageTitle: '#ffffff',
  pageMuted: 'rgba(255, 255, 255, 0.72)',
  cardBg: '#ffffff',
  cardBorder: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#64748b',
  headerBg: '#f8fafc',
  rowHover: '#f1f5f9',
  divider: '#e2e8f0',
};

const STATUS_CHIP: Record<string, { bg: string; color: string; border: string }> = {
  active:      { bg: '#dcfce7', color: '#166534', border: '#86efac' },
  open:        { bg: '#dcfce7', color: '#166534', border: '#86efac' },
  draft:       { bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
  pending:     { bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
  closed:      { bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  rejected:    { bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  shortlisted: { bg: '#e0f2fe', color: '#075985', border: '#7dd3fc' },
  reviewed:    { bg: '#ede9fe', color: '#4c1d95', border: '#c4b5fd' },
  hired:       { bg: '#dcfce7', color: '#166534', border: '#86efac' },
  default:     { bg: '#f1f5f9', color: '#334155', border: '#cbd5e1' },
};

const chipSx = (status: string) => {
  const tone = STATUS_CHIP[status.toLowerCase()] ?? STATUS_CHIP.default;
  return {
    height: 28,
    fontWeight: 600,
    fontSize: '0.75rem',
    borderRadius: '6px',
    bgcolor: tone.bg,
    color: tone.color,
    border: `1px solid ${tone.border}`,
    '& .MuiChip-label': { px: 1.25 },
  };
};

const filterChipSx = (active: boolean) => ({
  height: 30,
  fontWeight: 600,
  fontSize: '0.8125rem',
  borderRadius: '8px',
  px: 0.5,
  bgcolor: active ? '#1976d2' : '#f1f5f9',
  color: active ? '#ffffff' : COLORS.textMuted,
  border: active ? '1px solid #1976d2' : `1px solid ${COLORS.cardBorder}`,
  '& .MuiChip-label': { px: 1.25 },
  '&:hover': { bgcolor: active ? '#1565c0' : '#e2e8f0' },
});

const tableHeaderCellSx = {
  fontWeight: 700,
  fontSize: '0.75rem',
  letterSpacing: '0.05em',
  textTransform: 'uppercase' as const,
  color: '#475569',
  bgcolor: COLORS.headerBg,
  borderBottom: `1px solid ${COLORS.divider}`,
  py: 1.5,
  px: 2,
  whiteSpace: 'nowrap' as const,
};

const tableBodyCellSx = {
  py: 1.5,
  px: 2,
  borderColor: COLORS.divider,
  verticalAlign: 'middle' as const,
  color: COLORS.text,
};

const cardSurfaceSx = {
  bgcolor: COLORS.cardBg,
  color: COLORS.text,
  border: `1px solid ${COLORS.cardBorder}`,
  borderRadius: 2,
  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)',
  overflow: 'hidden',
};

// ─── Create-job form type ─────────────────────────────────────────────────────

interface CreateJobFormData {
  title: string;
  company: { name: string; logo: string; website: string; size: string; industry: string };
  location: { city: string; country: string; isRemote: boolean; address: string };
  type: string;
  education: string;
  description: string;
  requirements: string[];
  responsibilities: string[];
  skills: string[];
  experience: { min: number; max: number; unit: string };
  salary: { min: number; max: number; currency: string; period: string; isNegotiable: boolean };
  benefits: Array<{ title: string; description: string }>;
  postedDate: string;
  deadline: string;
  status: string;
  metadata: { isUrgent: boolean; isFeatured: boolean; tags: string[] };
}

const BLANK_JOB: CreateJobFormData = {
  title: '',
  company: { name: '', logo: '', website: '', size: '', industry: '' },
  location: { city: '', country: '', isRemote: false, address: '' },
  type: '',
  education: '',
  description: '',
  requirements: [''],
  responsibilities: [''],
  skills: [''],
  experience: { min: 0, max: 0, unit: 'years' },
  salary: { min: 0, max: 0, currency: 'USD', period: 'yearly', isNegotiable: false },
  benefits: [{ title: '', description: '' }],
  postedDate: new Date().toISOString(),
  deadline: '',
  status: 'active',
  metadata: { isUrgent: false, isFeatured: false, tags: [] },
};

// ─── Component ───────────────────────────────────────────────────────────────

const AdminJobs: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active tab: 0 = Listings, 1 = Applications
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') === 'applications' ? 1 : 0);

  // Data
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [appStats, setAppStats] = useState<any>(null);

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter chips
  const [jobFilter, setJobFilter] = useState('all');
  const [appFilter, setAppFilter] = useState('all');

  // Create-job dialog
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newJob, setNewJob] = useState<CreateJobFormData>(BLANK_JOB);

  // Job status dialog
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [newJobStatus, setNewJobStatus] = useState('');

  // Application details dialog
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Application status dialog
  const [appStatusDialogOpen, setAppStatusDialogOpen] = useState(false);
  const [appStatusTarget, setAppStatusTarget] = useState<JobApplication | null>(null);
  const [newAppStatus, setNewAppStatus] = useState('');
  const [appFeedback, setAppFeedback] = useState('');

  // ── Sync tab with URL param ──────────────────────────────────────────────
  useEffect(() => {
    if (searchParams.get('tab') === 'applications') setActiveTab(1);
  }, [searchParams]);

  const handleTabChange = (_: React.SyntheticEvent, value: number) => {
    setActiveTab(value);
    if (value === 1) setSearchParams({ tab: 'applications' });
    else setSearchParams({});
  };

  // ── Fetch ────────────────────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const jobsResponse = await getJobs({ page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'desc' });
      setJobs(jobsResponse.data?.data || []);

      const [appsResult, appStatsResult] = await Promise.allSettled([
        getJobApplications({ page: 1, limit: 100, sortBy: 'createdAt', sortOrder: 'desc' }),
        getJobApplicationStatistics(),
      ]);

      if (appsResult.status === 'fulfilled') {
        setApplications((appsResult.value as any).data || []);
      } else {
        setApplications([]);
      }
      if (appStatsResult.status === 'fulfilled') {
        setAppStats((appStatsResult.value as any).data || null);
      }
    } catch (err) {
      console.error('Error fetching jobs:', err);
      setError('Failed to load jobs. Please try again.');
      setJobs([]);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ── Derived counts ───────────────────────────────────────────────────────
  const activeCount = jobs.filter((j) => j.status === 'active').length;
  const featuredCount = jobs.filter((j) => j.metadata?.isFeatured).length;
  const totalApplicants = appStats?.totalApplications ?? applications.length;

  const stats = [
    { label: 'Total Jobs',       value: jobs.length,     icon: <WorkIcon fontSize="small" />,     accent: '#1976d2', soft: '#e3f2fd' },
    { label: 'Active Jobs',      value: activeCount,      icon: <ActiveIcon fontSize="small" />,   accent: '#2e7d32', soft: '#e8f5e9' },
    { label: 'Total Applicants', value: totalApplicants,  icon: <PeopleIcon fontSize="small" />,   accent: '#0288d1', soft: '#e1f5fe' },
    { label: 'Featured',         value: featuredCount,    icon: <FeaturedIcon fontSize="small" />, accent: '#ed6c02', soft: '#fff3e0' },
  ];

  // ── Filtered lists ───────────────────────────────────────────────────────
  const jobStatusCounts = useMemo(() => ({
    all:    jobs.length,
    active: jobs.filter((j) => j.status === 'active').length,
    draft:  jobs.filter((j) => j.status === 'draft').length,
    closed: jobs.filter((j) => j.status === 'closed').length,
  }), [jobs]);

  const appStatusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: applications.length, pending: 0, reviewed: 0, shortlisted: 0, rejected: 0, hired: 0 };
    applications.forEach((a) => {
      const k = (a.status || '').toLowerCase();
      if (k in counts) counts[k] += 1;
    });
    return counts;
  }, [applications]);

  const filteredJobs = useMemo(() => {
    if (jobFilter === 'all') return jobs;
    return jobs.filter((j) => j.status === jobFilter);
  }, [jobs, jobFilter]);

  const filteredApplications = useMemo(() => {
    if (appFilter === 'all') return applications;
    return applications.filter((a) => (a.status || '').toLowerCase() === appFilter);
  }, [applications, appFilter]);

  // ── Helpers ──────────────────────────────────────────────────────────────
  const formatDate = (ds: string | undefined) => {
    if (!ds) return '—';
    const d = new Date(ds);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatStatusLabel = (s: string) =>
    s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : 'Unknown';

  const getApplicantName = (a: any) =>
    a.applicantName ||
    `${a.firstName || ''} ${a.lastName || ''}`.trim() ||
    a.email ||
    '—';

  // ── Job handlers ─────────────────────────────────────────────────────────
  const handleToggleFeature = async (jobId: string, currentFeatured: boolean) => {
    try {
      await toggleJobFeature(jobId, { isFeatured: !currentFeatured });
      fetchData();
    } catch (err) {
      console.error('Error toggling feature:', err);
    }
  };

  const openJobStatusDialog = (job: Job) => {
    setSelectedJob(job);
    setNewJobStatus(job.status);
    setStatusDialogOpen(true);
  };

  const handleJobStatusUpdate = async () => {
    if (!selectedJob) return;
    try {
      await updateJobStatus(selectedJob._id, newJobStatus);
      setStatusDialogOpen(false);
      fetchData();
    } catch (err) {
      console.error('Error updating job status:', err);
    }
  };

  // ── Create job handlers ──────────────────────────────────────────────────
  const handleAddField = (field: 'requirements' | 'responsibilities' | 'skills') => {
    setNewJob((prev) => ({ ...prev, [field]: [...prev[field], ''] }));
  };
  const handleRemoveField = (field: 'requirements' | 'responsibilities' | 'skills', index: number) => {
    setNewJob((prev) => ({ ...prev, [field]: prev[field].filter((_, i) => i !== index) }));
  };
  const handleFieldChange = (field: 'requirements' | 'responsibilities' | 'skills', index: number, value: string) => {
    setNewJob((prev) => ({ ...prev, [field]: prev[field].map((item, i) => (i === index ? value : item)) }));
  };
  const handleAddBenefit = () => {
    setNewJob((prev) => ({ ...prev, benefits: [...prev.benefits, { title: '', description: '' }] }));
  };
  const handleRemoveBenefit = (index: number) => {
    setNewJob((prev) => ({ ...prev, benefits: prev.benefits.filter((_, i) => i !== index) }));
  };
  const handleBenefitChange = (index: number, field: 'title' | 'description', value: string) => {
    setNewJob((prev) => ({ ...prev, benefits: prev.benefits.map((b, i) => (i === index ? { ...b, [field]: value } : b)) }));
  };
  const handleCreateJob = async () => {
    try {
      await createJob(newJob);
      setCreateDialogOpen(false);
      setNewJob(BLANK_JOB);
      fetchData();
    } catch (err) {
      console.error('Error creating job:', err);
    }
  };

  // ── Application handlers ─────────────────────────────────────────────────
  const handleViewApplicationDetails = async (applicationId: string) => {
    try {
      setDetailsLoading(true);
      setError(null);
      const application = await getJobApplicationDetails(applicationId);
      setSelectedApplication(application);
      setDetailsDialogOpen(true);
    } catch (err) {
      console.error('Error fetching application details:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch application details');
    } finally {
      setDetailsLoading(false);
    }
  };

  const openAppStatusDialog = (app: JobApplication) => {
    setAppStatusTarget(app);
    setNewAppStatus(app.status || 'pending');
    setAppFeedback('');
    setAppStatusDialogOpen(true);
  };

  const handleAppStatusUpdate = async () => {
    if (!appStatusTarget) return;
    try {
      await updateJobApplicationStatus(appStatusTarget._id, { status: newAppStatus, feedback: appFeedback });
      setAppStatusDialogOpen(false);
      fetchData();
    } catch (err) {
      console.error('Error updating application status:', err);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: '100%',
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        px: { xs: 0.5, sm: 1 },
        py: { xs: 1, md: 1.5 },
        boxSizing: 'border-box',
      }}
    >
      {/* ── Header ── */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 1.5,
          mb: 1.5,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            component="h1"
            sx={{ fontWeight: 700, color: COLORS.pageTitle, fontSize: { xs: '1.5rem', md: '1.75rem' }, lineHeight: 1.25, mb: 0.5 }}
          >
            Jobs
          </Typography>
          <Typography variant="body2" sx={{ color: COLORS.pageMuted, maxWidth: 520 }}>
            Manage job listings and review applicant submissions
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} flexShrink={0}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshIcon />}
            onClick={fetchData}
            disabled={loading}
            sx={{
              color: COLORS.pageTitle,
              borderColor: 'rgba(255,255,255,0.35)',
              textTransform: 'none',
              fontWeight: 600,
              '&:hover': { borderColor: COLORS.pageTitle, bgcolor: 'rgba(255,255,255,0.08)' },
            }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={() => setCreateDialogOpen(true)}
            sx={{ fontWeight: 600, textTransform: 'none', px: 2, boxShadow: 'none', '&:hover': { boxShadow: 'none' } }}
          >
            Create Job
          </Button>
        </Stack>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* ── Stats cards ── */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' },
          gap: 1.5,
          width: '100%',
          mb: 2,
        }}
      >
        {stats.map((stat) => (
          <Card key={stat.label} elevation={0} sx={{ ...cardSurfaceSx, width: '100%', minWidth: 0 }}>
            <CardContent
              sx={{
                p: 1.75,
                '&:last-child': { pb: 1.75 },
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" sx={{ color: COLORS.textMuted, fontWeight: 600, letterSpacing: '0.02em', display: 'block', mb: 0.5 }}>
                  {stat.label}
                </Typography>
                {loading ? (
                  <Skeleton width={40} height={32} />
                ) : (
                  <Typography sx={{ fontSize: '1.5rem', fontWeight: 700, color: COLORS.text, lineHeight: 1.2 }}>
                    {stat.value}
                  </Typography>
                )}
              </Box>
              <Avatar sx={{ width: 40, height: 40, flexShrink: 0, bgcolor: stat.soft, color: stat.accent }}>
                {stat.icon}
              </Avatar>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* ── Main panel ── */}
      <Card elevation={0} sx={{ ...cardSurfaceSx, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Tab bar + filter chips */}
        <Box
          sx={{
            px: { xs: 1.5, md: 2 },
            minHeight: 56,
            flexShrink: 0,
            borderBottom: `1px solid ${COLORS.divider}`,
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'stretch', md: 'center' },
            justifyContent: 'space-between',
            gap: { xs: 1, md: 2 },
          }}
        >
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            sx={{
              minHeight: 56,
              height: 56,
              '& .MuiTabs-flexContainer': { gap: 0.5, height: 56, alignItems: 'center' },
              '& .MuiTabs-scroller': { height: 56 },
              '& .MuiTab-root': { minHeight: 56, height: 56, textTransform: 'none', fontWeight: 600, fontSize: '0.9rem', color: COLORS.textMuted, px: 2, py: 0 },
              '& .Mui-selected': { color: `${COLORS.text} !important` },
              '& .MuiTabs-indicator': { height: 3, borderRadius: '3px 3px 0 0', bgcolor: '#1976d2' },
            }}
          >
            <Tab
              label={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <span>Listings</span>
                  <Chip
                    label={jobs.length}
                    size="small"
                    sx={{ height: 22, minWidth: 28, fontWeight: 700, fontSize: '0.7rem', bgcolor: activeTab === 0 ? '#e3f2fd' : '#f1f5f9', color: activeTab === 0 ? '#1565c0' : COLORS.textMuted }}
                  />
                </Stack>
              }
            />
            <Tab
              label={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <span>Applications</span>
                  <Chip
                    label={applications.length}
                    size="small"
                    sx={{ height: 22, minWidth: 28, fontWeight: 700, fontSize: '0.7rem', bgcolor: activeTab === 1 ? '#e3f2fd' : '#f1f5f9', color: activeTab === 1 ? '#1565c0' : COLORS.textMuted }}
                  />
                </Stack>
              }
            />
          </Tabs>

          {/* Filter chips */}
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            flexWrap="wrap"
            alignItems="center"
            justifyContent={{ xs: 'flex-start', md: 'flex-end' }}
            sx={{ minHeight: { xs: 'auto', md: 56 }, py: { xs: 1, md: 0 }, flexShrink: 0 }}
          >
            {activeTab === 0
              ? (
                  [
                    { key: 'all',    label: 'All',    count: jobStatusCounts.all },
                    { key: 'active', label: 'Active', count: jobStatusCounts.active },
                    { key: 'draft',  label: 'Draft',  count: jobStatusCounts.draft },
                    { key: 'closed', label: 'Closed', count: jobStatusCounts.closed },
                  ] as const
                ).map((item) => (
                  <Chip key={item.key} clickable label={`${item.label} (${item.count})`} onClick={() => setJobFilter(item.key)} sx={filterChipSx(jobFilter === item.key)} />
                ))
              : (
                  [
                    { key: 'all',         label: 'All',         count: appStatusCounts.all },
                    { key: 'pending',     label: 'Pending',     count: appStatusCounts.pending },
                    { key: 'reviewed',    label: 'Reviewed',    count: appStatusCounts.reviewed },
                    { key: 'shortlisted', label: 'Shortlisted', count: appStatusCounts.shortlisted },
                    { key: 'rejected',    label: 'Rejected',    count: appStatusCounts.rejected },
                    { key: 'hired',       label: 'Hired',       count: appStatusCounts.hired },
                  ] as const
                ).map((item) => (
                  <Chip key={item.key} clickable label={`${item.label} (${item.count})`} onClick={() => setAppFilter(item.key)} sx={filterChipSx(appFilter === item.key)} />
                ))}
          </Stack>
        </Box>

        {/* ── Listings table ── */}
        {activeTab === 0 && (
          <TableContainer sx={{ width: '100%', flex: 1, minHeight: 0 }}>
            {loading ? (
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <CircularProgress size={36} />
                <Typography variant="body2" sx={{ mt: 2, color: COLORS.textMuted }}>Loading jobs…</Typography>
              </Box>
            ) : filteredJobs.length === 0 ? (
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <WorkIcon sx={{ fontSize: 40, color: '#cbd5e1', mb: 1 }} />
                <Typography sx={{ color: COLORS.textMuted, mb: 2 }}>No jobs found for this filter.</Typography>
                <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => setCreateDialogOpen(true)} sx={{ textTransform: 'none', fontWeight: 600 }}>
                  Create Job
                </Button>
              </Box>
            ) : (
              <Table sx={{ minWidth: 760 }} size="medium">
                <TableHead>
                  <TableRow>
                    <TableCell sx={tableHeaderCellSx}>Company</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Title</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Location</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Type</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Status</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Applications</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Deadline</TableCell>
                    <TableCell sx={{ ...tableHeaderCellSx, textAlign: 'right' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredJobs.map((job) => (
                    <TableRow
                      key={job._id}
                      hover
                      sx={{ '&:hover': { bgcolor: `${COLORS.rowHover} !important` }, '&:last-child td': { borderBottom: 0 } }}
                    >
                      <TableCell sx={tableBodyCellSx}>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <Avatar src={job.company?.logo} alt={job.company?.name} sx={{ width: 32, height: 32, fontSize: '0.8rem', bgcolor: '#e3f2fd', color: '#1565c0' }}>
                            {job.company?.name?.charAt(0).toUpperCase()}
                          </Avatar>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: COLORS.text }}>
                            {job.company?.name || '—'}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={tableBodyCellSx}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: COLORS.text }}>
                          {job.title}
                        </Typography>
                        {job.metadata?.isUrgent && (
                          <Typography variant="caption" sx={{ color: '#dc2626', fontWeight: 600 }}>Urgent</Typography>
                        )}
                      </TableCell>
                      <TableCell sx={tableBodyCellSx}>
                        <Typography variant="body2" sx={{ color: COLORS.textMuted }}>
                          {job.location?.isRemote
                            ? 'Remote'
                            : job.location?.city
                            ? `${job.location.city}, ${job.location.country || ''}`
                            : '—'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={tableBodyCellSx}>
                        <Typography variant="body2" sx={{ color: COLORS.textMuted }}>{job.type || '—'}</Typography>
                      </TableCell>
                      <TableCell sx={tableBodyCellSx}>
                        <Chip label={formatStatusLabel(job.status)} size="small" sx={chipSx(job.status)} />
                      </TableCell>
                      <TableCell sx={tableBodyCellSx}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: COLORS.text }}>
                          {job.applications?.total ?? 0}
                        </Typography>
                      </TableCell>
                      <TableCell sx={tableBodyCellSx}>
                        <Typography variant="body2" sx={{ color: COLORS.textMuted }}>
                          {formatDate(job.deadline)}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ ...tableBodyCellSx, textAlign: 'right' }}>
                        <Stack direction="row" spacing={0.75} justifyContent="flex-end" alignItems="center">
                          <Tooltip title={job.metadata?.isFeatured ? 'Unfeature' : 'Feature'}>
                            <IconButton
                              size="small"
                              onClick={() => handleToggleFeature(job._id, job.metadata?.isFeatured ?? false)}
                              sx={{
                                width: 34, height: 34,
                                color: job.metadata?.isFeatured ? '#ed6c02' : COLORS.textMuted,
                                border: `1px solid ${job.metadata?.isFeatured ? '#fdba74' : COLORS.cardBorder}`,
                                borderRadius: 1.5,
                                bgcolor: job.metadata?.isFeatured ? '#fff7ed' : 'transparent',
                                '&:hover': { color: '#ed6c02', borderColor: '#fdba74', bgcolor: '#fff7ed' },
                              }}
                            >
                              {job.metadata?.isFeatured ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Update status">
                            <IconButton
                              size="small"
                              onClick={() => openJobStatusDialog(job)}
                              sx={{
                                width: 34, height: 34,
                                color: COLORS.textMuted,
                                border: `1px solid ${COLORS.cardBorder}`,
                                borderRadius: 1.5,
                                '&:hover': { color: '#1976d2', borderColor: '#90caf9', bgcolor: '#e3f2fd' },
                              }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit job">
                            <IconButton
                              size="small"
                              onClick={() => navigate(`/jobs/edit/${job._id}`)}
                              sx={{
                                width: 34, height: 34,
                                color: '#1976d2',
                                border: '1px solid #90caf9',
                                borderRadius: 1.5,
                                bgcolor: '#e3f2fd',
                                '&:hover': { bgcolor: '#bbdefb' },
                              }}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TableContainer>
        )}

        {/* ── Applications table ── */}
        {activeTab === 1 && (
          <TableContainer sx={{ width: '100%', flex: 1, minHeight: 0 }}>
            {loading ? (
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <CircularProgress size={36} />
                <Typography variant="body2" sx={{ mt: 2, color: COLORS.textMuted }}>Loading applications…</Typography>
              </Box>
            ) : (
              <Table sx={{ minWidth: 800 }} size="medium">
                <TableHead>
                  <TableRow>
                    <TableCell sx={tableHeaderCellSx}>Applicant</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Job Title</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Company</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Experience</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Applied</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Status</TableCell>
                    <TableCell sx={{ ...tableHeaderCellSx, textAlign: 'right' }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredApplications.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                        <PeopleIcon sx={{ fontSize: 40, color: '#cbd5e1', mb: 1 }} />
                        <Typography sx={{ color: COLORS.textMuted }}>No applications found for this filter.</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredApplications.map((app) => (
                      <TableRow
                        key={app._id}
                        hover
                        sx={{ '&:hover': { bgcolor: `${COLORS.rowHover} !important` }, '&:last-child td': { borderBottom: 0 } }}
                      >
                        <TableCell sx={tableBodyCellSx}>
                          <Stack direction="row" spacing={1.25} alignItems="center">
                            <Avatar sx={{ width: 34, height: 34, bgcolor: '#e3f2fd', color: '#1565c0', fontSize: '0.8rem', fontWeight: 700 }}>
                              {getApplicantName(app).charAt(0).toUpperCase()}
                            </Avatar>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: COLORS.text }}>
                                {getApplicantName(app)}
                              </Typography>
                              <Typography variant="caption" sx={{ color: COLORS.textMuted }}>
                                {app.email || ''}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell sx={tableBodyCellSx}>
                          <Typography variant="body2" sx={{ color: COLORS.text, fontWeight: 500 }}>
                            {(app as any).jobId?.title || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell sx={tableBodyCellSx}>
                          <Typography variant="body2" sx={{ color: COLORS.textMuted }}>
                            {(app as any).jobId?.company?.name || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell sx={tableBodyCellSx}>
                          <Typography variant="body2" sx={{ color: COLORS.textMuted }}>
                            {app.experience
                              ? `${app.experience.years || 0}y ${app.experience.months || 0}m`
                              : '—'}
                          </Typography>
                        </TableCell>
                        <TableCell sx={tableBodyCellSx}>
                          <Typography variant="body2" sx={{ color: COLORS.textMuted }}>
                            {formatDate(app.createdAt)}
                          </Typography>
                        </TableCell>
                        <TableCell sx={tableBodyCellSx}>
                          <Chip label={formatStatusLabel(app.status || 'pending')} size="small" sx={chipSx(app.status || 'pending')} />
                        </TableCell>
                        <TableCell sx={{ ...tableBodyCellSx, textAlign: 'right' }}>
                          <Stack direction="row" spacing={0.75} justifyContent="flex-end" alignItems="center">
                            <Tooltip title="View details">
                              <IconButton
                                size="small"
                                onClick={() => handleViewApplicationDetails(app._id)}
                                disabled={detailsLoading}
                                sx={{
                                  width: 34, height: 34,
                                  color: COLORS.textMuted,
                                  border: `1px solid ${COLORS.cardBorder}`,
                                  borderRadius: 1.5,
                                  '&:hover': { color: '#1976d2', borderColor: '#90caf9', bgcolor: '#e3f2fd' },
                                }}
                              >
                                <VisibilityIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Button
                              variant="contained"
                              size="small"
                              disableElevation
                              onClick={() => openAppStatusDialog(app)}
                              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5, px: 1.75, height: 32 }}
                            >
                              Update Status
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </TableContainer>
        )}
      </Card>

      {/* ═══════════════════════════════════════════════════
          Dialogs
      ═══════════════════════════════════════════════════ */}

      {/* Job Status Update Dialog */}
      <Dialog
        open={statusDialogOpen}
        onClose={() => setStatusDialogOpen(false)}
        PaperProps={{ sx: { borderRadius: 2, minWidth: { xs: '90%', sm: 400 }, color: COLORS.text } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: COLORS.text }}>Update Job Status</DialogTitle>
        <DialogContent>
          {selectedJob && (
            <Typography variant="body2" sx={{ mt: 1, mb: 2, color: COLORS.textMuted }}>
              {selectedJob.title} — {selectedJob.company?.name}
            </Typography>
          )}
          <FormControl fullWidth sx={{ mt: 1 }}>
            <InputLabel>Status</InputLabel>
            <Select label="Status" value={newJobStatus} onChange={(e) => setNewJobStatus(e.target.value)}>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="closed">Closed</MenuItem>
              <MenuItem value="draft">Draft</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setStatusDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleJobStatusUpdate} variant="contained" disabled={!newJobStatus}>Update</Button>
        </DialogActions>
      </Dialog>

      {/* Application Details Dialog */}
      <Dialog
        open={detailsDialogOpen}
        onClose={() => setDetailsDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2, color: COLORS.text } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: COLORS.text }}>Application Details</DialogTitle>
        <DialogContent>
          {detailsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : selectedApplication ? (
            <Grid container spacing={3} sx={{ mt: 0.5 }}>
              {/* Personal */}
              <Grid size={12}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: COLORS.text }} gutterBottom>Personal Information</Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography variant="body2" sx={{ color: COLORS.textMuted }}>Name</Typography>
                    <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{selectedApplication.applicantName || '—'}</Typography>
                    <Typography variant="body2" sx={{ color: COLORS.textMuted, mt: 1 }}>Email</Typography>
                    <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{selectedApplication.email || '—'}</Typography>
                    <Typography variant="body2" sx={{ color: COLORS.textMuted, mt: 1 }}>Phone</Typography>
                    <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{selectedApplication.phone || '—'}</Typography>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <Typography variant="body2" sx={{ color: COLORS.textMuted }}>Current Company</Typography>
                    <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{selectedApplication.currentCompany || '—'}</Typography>
                    <Typography variant="body2" sx={{ color: COLORS.textMuted, mt: 1 }}>Current Position</Typography>
                    <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{selectedApplication.currentPosition || '—'}</Typography>
                  </Grid>
                </Grid>
              </Grid>
              <Grid size={12}><Divider /></Grid>
              {/* Education */}
              <Grid size={12}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: COLORS.text }} gutterBottom>Education</Typography>
                {selectedApplication.education ? (
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="body2" sx={{ color: COLORS.textMuted }}>Degree</Typography>
                      <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{selectedApplication.education.degree || '—'}</Typography>
                      <Typography variant="body2" sx={{ color: COLORS.textMuted, mt: 1 }}>Field</Typography>
                      <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{selectedApplication.education.field || '—'}</Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="body2" sx={{ color: COLORS.textMuted }}>Institution</Typography>
                      <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{selectedApplication.education.institution || '—'}</Typography>
                      <Typography variant="body2" sx={{ color: COLORS.textMuted, mt: 1 }}>Graduation Year</Typography>
                      <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{selectedApplication.education.graduationYear || '—'}</Typography>
                    </Grid>
                  </Grid>
                ) : (
                  <Typography sx={{ color: COLORS.textMuted }}>No education information available</Typography>
                )}
              </Grid>
              <Grid size={12}><Divider /></Grid>
              {/* Experience */}
              <Grid size={12}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: COLORS.text }} gutterBottom>Experience</Typography>
                {selectedApplication.experience ? (
                  <Typography sx={{ color: COLORS.text }}>
                    {selectedApplication.experience.years || 0} years{' '}
                    {selectedApplication.experience.months || 0} months
                  </Typography>
                ) : (
                  <Typography sx={{ color: COLORS.textMuted }}>No experience information available</Typography>
                )}
              </Grid>
              <Grid size={12}><Divider /></Grid>
              {/* Job info */}
              <Grid size={12}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: COLORS.text }} gutterBottom>Job Information</Typography>
                {(selectedApplication as any).jobId ? (
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="body2" sx={{ color: COLORS.textMuted }}>Position</Typography>
                      <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{(selectedApplication as any).jobId.title || '—'}</Typography>
                      <Typography variant="body2" sx={{ color: COLORS.textMuted, mt: 1 }}>Company</Typography>
                      <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>{(selectedApplication as any).jobId.company?.name || '—'}</Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Typography variant="body2" sx={{ color: COLORS.textMuted }}>Location</Typography>
                      <Typography sx={{ color: COLORS.text, fontWeight: 500 }}>
                        {(selectedApplication as any).jobId.location?.isRemote
                          ? 'Remote'
                          : (selectedApplication as any).jobId.location
                          ? `${(selectedApplication as any).jobId.location.city || ''}, ${(selectedApplication as any).jobId.location.country || ''}`
                          : '—'}
                      </Typography>
                    </Grid>
                  </Grid>
                ) : (
                  <Typography sx={{ color: COLORS.textMuted }}>No job information available</Typography>
                )}
              </Grid>
              <Grid size={12}><Divider /></Grid>
              {/* Application details */}
              <Grid size={12}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: COLORS.text }} gutterBottom>Application Details</Typography>
                <Typography variant="body2" sx={{ color: COLORS.textMuted }}>Cover Letter</Typography>
                <Typography sx={{ color: COLORS.text, mt: 0.5, mb: 2 }}>
                  {selectedApplication.coverLetter || 'No cover letter provided'}
                </Typography>
                <Typography variant="body2" sx={{ color: COLORS.textMuted, mb: 1 }}>Resume</Typography>
                {selectedApplication.resumeUrl || (selectedApplication as any).resume ? (
                  <Button
                    variant="contained"
                    size="small"
                    sx={{ textTransform: 'none', fontWeight: 600 }}
                    onClick={async () => {
                      try {
                        await downloadJobApplicationResume(selectedApplication._id, selectedApplication.resumeUrl);
                      } catch {
                        alert('Could not open resume. Please try again.');
                      }
                    }}
                  >
                    View Resume
                  </Button>
                ) : (
                  <Typography sx={{ color: COLORS.textMuted }}>No resume available</Typography>
                )}
              </Grid>
              {/* Status history */}
              {selectedApplication.statusHistory?.length > 0 && (
                <>
                  <Grid size={12}><Divider /></Grid>
                  <Grid size={12}>
                    <Typography variant="h6" sx={{ fontWeight: 600, color: COLORS.text }} gutterBottom>Status History</Typography>
                    <List dense>
                      {selectedApplication.statusHistory.map((sh: any) => (
                        <ListItem key={sh._id} disableGutters>
                          <ListItemText
                            primary={<Typography sx={{ fontWeight: 600, color: COLORS.text }}>{sh.status}</Typography>}
                            secondary={`${new Date(sh.date).toLocaleString()} — ${sh.note || 'No note'}`}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Grid>
                </>
              )}
            </Grid>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDetailsDialogOpen(false)}>Close</Button>
          {selectedApplication && (
            <Button
              variant="contained"
              onClick={() => {
                setDetailsDialogOpen(false);
                openAppStatusDialog(selectedApplication);
              }}
            >
              Update Status
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Application Status Update Dialog */}
      <Dialog
        open={appStatusDialogOpen}
        onClose={() => setAppStatusDialogOpen(false)}
        PaperProps={{ sx: { borderRadius: 2, minWidth: { xs: '90%', sm: 420 }, color: COLORS.text } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: COLORS.text }}>Update Application Status</DialogTitle>
        <DialogContent>
          {appStatusTarget && (
            <Typography variant="body2" sx={{ mt: 1, mb: 2, color: COLORS.textMuted }}>
              {getApplicantName(appStatusTarget)} ({appStatusTarget.email})
            </Typography>
          )}
          <FormControl fullWidth sx={{ mt: 1 }}>
            <InputLabel>Status</InputLabel>
            <Select label="Status" value={newAppStatus} onChange={(e) => setNewAppStatus(e.target.value)}>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="reviewed">Reviewed</MenuItem>
              <MenuItem value="shortlisted">Shortlisted</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
              <MenuItem value="hired">Hired</MenuItem>
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Feedback (optional)"
            multiline
            rows={4}
            value={appFeedback}
            onChange={(e) => setAppFeedback(e.target.value)}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAppStatusDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleAppStatusUpdate} variant="contained" disabled={!newAppStatus}>Update</Button>
        </DialogActions>
      </Dialog>

      {/* Create Job Dialog */}
      <Dialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2, color: COLORS.text } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: COLORS.text }}>Create New Job</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid size={12}>
              <TextField fullWidth label="Job Title" value={newJob.title}
                onChange={(e) => setNewJob((p) => ({ ...p, title: e.target.value }))} />
            </Grid>

            {/* Company */}
            <Grid size={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', mb: 0.5 }}>
                Company Information
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Company Name" value={newJob.company.name}
                onChange={(e) => setNewJob((p) => ({ ...p, company: { ...p.company, name: e.target.value } }))} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Company Logo URL" value={newJob.company.logo}
                onChange={(e) => setNewJob((p) => ({ ...p, company: { ...p.company, logo: e.target.value } }))} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Company Website" value={newJob.company.website}
                onChange={(e) => setNewJob((p) => ({ ...p, company: { ...p.company, website: e.target.value } }))} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Company Size" value={newJob.company.size}
                onChange={(e) => setNewJob((p) => ({ ...p, company: { ...p.company, size: e.target.value } }))} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Industry" value={newJob.company.industry}
                onChange={(e) => setNewJob((p) => ({ ...p, company: { ...p.company, industry: e.target.value } }))} />
            </Grid>

            {/* Location */}
            <Grid size={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', mb: 0.5 }}>
                Location
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="City" value={newJob.location.city}
                onChange={(e) => setNewJob((p) => ({ ...p, location: { ...p.location, city: e.target.value } }))} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Country" value={newJob.location.country}
                onChange={(e) => setNewJob((p) => ({ ...p, location: { ...p.location, country: e.target.value } }))} />
            </Grid>
            <Grid size={12}>
              <TextField fullWidth label="Address" value={newJob.location.address}
                onChange={(e) => setNewJob((p) => ({ ...p, location: { ...p.location, address: e.target.value } }))} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Remote Work</InputLabel>
                <Select label="Remote Work" value={newJob.location.isRemote ? 'yes' : 'no'}
                  onChange={(e) => setNewJob((p) => ({ ...p, location: { ...p.location, isRemote: e.target.value === 'yes' } }))}>
                  <MenuItem value="yes">Yes</MenuItem>
                  <MenuItem value="no">No</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {/* Job details */}
            <Grid size={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', mb: 0.5 }}>
                Job Details
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Job Type</InputLabel>
                <Select label="Job Type" value={newJob.type}
                  onChange={(e) => setNewJob((p) => ({ ...p, type: e.target.value }))}>
                  <MenuItem value="Full-time">Full Time</MenuItem>
                  <MenuItem value="Part-time">Part Time</MenuItem>
                  <MenuItem value="Contract">Contract</MenuItem>
                  <MenuItem value="Internship">Internship</MenuItem>
                  <MenuItem value="Freelance">Freelance</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Education Requirement" value={newJob.education}
                onChange={(e) => setNewJob((p) => ({ ...p, education: e.target.value }))} />
            </Grid>

            {/* Experience */}
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth type="number" label="Min Experience" value={newJob.experience.min}
                onChange={(e) => setNewJob((p) => ({ ...p, experience: { ...p.experience, min: parseInt(e.target.value) || 0 } }))} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth type="number" label="Max Experience" value={newJob.experience.max}
                onChange={(e) => setNewJob((p) => ({ ...p, experience: { ...p.experience, max: parseInt(e.target.value) || 0 } }))} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth>
                <InputLabel>Unit</InputLabel>
                <Select label="Unit" value={newJob.experience.unit}
                  onChange={(e) => setNewJob((p) => ({ ...p, experience: { ...p.experience, unit: e.target.value } }))}>
                  <MenuItem value="years">Years</MenuItem>
                  <MenuItem value="months">Months</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {/* Salary */}
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth type="number" label="Min Salary" value={newJob.salary.min}
                onChange={(e) => setNewJob((p) => ({ ...p, salary: { ...p.salary, min: parseInt(e.target.value) || 0 } }))} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth type="number" label="Max Salary" value={newJob.salary.max}
                onChange={(e) => setNewJob((p) => ({ ...p, salary: { ...p.salary, max: parseInt(e.target.value) || 0 } }))} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth>
                <InputLabel>Currency</InputLabel>
                <Select label="Currency" value={newJob.salary.currency}
                  onChange={(e) => setNewJob((p) => ({ ...p, salary: { ...p.salary, currency: e.target.value } }))}>
                  <MenuItem value="USD">USD</MenuItem>
                  <MenuItem value="PKR">PKR</MenuItem>
                  <MenuItem value="EUR">EUR</MenuItem>
                  <MenuItem value="GBP">GBP</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Pay Period</InputLabel>
                <Select label="Pay Period" value={newJob.salary.period}
                  onChange={(e) => setNewJob((p) => ({ ...p, salary: { ...p.salary, period: e.target.value } }))}>
                  <MenuItem value="yearly">Yearly</MenuItem>
                  <MenuItem value="monthly">Monthly</MenuItem>
                  <MenuItem value="hourly">Hourly</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Negotiable</InputLabel>
                <Select label="Negotiable" value={newJob.salary.isNegotiable ? 'yes' : 'no'}
                  onChange={(e) => setNewJob((p) => ({ ...p, salary: { ...p.salary, isNegotiable: e.target.value === 'yes' } }))}>
                  <MenuItem value="yes">Yes</MenuItem>
                  <MenuItem value="no">No</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {/* Description */}
            <Grid size={12}>
              <TextField fullWidth multiline rows={4} label="Job Description" value={newJob.description}
                onChange={(e) => setNewJob((p) => ({ ...p, description: e.target.value }))} />
            </Grid>

            {/* Requirements */}
            <Grid size={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', mb: 1 }}>
                Requirements
              </Typography>
              <Stack spacing={1.5}>
                {newJob.requirements.map((req, i) => (
                  <Box key={i} sx={{ display: 'flex', gap: 1 }}>
                    <TextField fullWidth value={req} onChange={(e) => handleFieldChange('requirements', i, e.target.value)} />
                    <IconButton onClick={() => handleRemoveField('requirements', i)} color="error" size="small" sx={{ mt: 0.5 }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
                <Button variant="outlined" size="small" onClick={() => handleAddField('requirements')} sx={{ alignSelf: 'flex-start', textTransform: 'none' }}>
                  Add Requirement
                </Button>
              </Stack>
            </Grid>

            {/* Responsibilities */}
            <Grid size={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', mb: 1 }}>
                Responsibilities
              </Typography>
              <Stack spacing={1.5}>
                {newJob.responsibilities.map((resp, i) => (
                  <Box key={i} sx={{ display: 'flex', gap: 1 }}>
                    <TextField fullWidth value={resp} onChange={(e) => handleFieldChange('responsibilities', i, e.target.value)} />
                    <IconButton onClick={() => handleRemoveField('responsibilities', i)} color="error" size="small" sx={{ mt: 0.5 }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
                <Button variant="outlined" size="small" onClick={() => handleAddField('responsibilities')} sx={{ alignSelf: 'flex-start', textTransform: 'none' }}>
                  Add Responsibility
                </Button>
              </Stack>
            </Grid>

            {/* Skills */}
            <Grid size={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', mb: 1 }}>
                Skills
              </Typography>
              <Stack spacing={1.5}>
                {newJob.skills.map((skill, i) => (
                  <Box key={i} sx={{ display: 'flex', gap: 1 }}>
                    <TextField fullWidth value={skill} onChange={(e) => handleFieldChange('skills', i, e.target.value)} />
                    <IconButton onClick={() => handleRemoveField('skills', i)} color="error" size="small" sx={{ mt: 0.5 }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
                <Button variant="outlined" size="small" onClick={() => handleAddField('skills')} sx={{ alignSelf: 'flex-start', textTransform: 'none' }}>
                  Add Skill
                </Button>
              </Stack>
            </Grid>

            {/* Benefits */}
            <Grid size={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', mb: 1 }}>
                Benefits
              </Typography>
              <Stack spacing={1.5}>
                {newJob.benefits.map((b, i) => (
                  <Box key={i} sx={{ display: 'flex', gap: 1 }}>
                    <TextField fullWidth label="Title" value={b.title} onChange={(e) => handleBenefitChange(i, 'title', e.target.value)} />
                    <TextField fullWidth label="Description" value={b.description} onChange={(e) => handleBenefitChange(i, 'description', e.target.value)} />
                    <IconButton onClick={() => handleRemoveBenefit(i)} color="error" size="small" sx={{ mt: 0.5 }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
                <Button variant="outlined" size="small" onClick={handleAddBenefit} sx={{ alignSelf: 'flex-start', textTransform: 'none' }}>
                  Add Benefit
                </Button>
              </Stack>
            </Grid>

            {/* Deadline */}
            <Grid size={12}>
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <DatePicker
                  label="Application Deadline"
                  value={newJob.deadline ? new Date(newJob.deadline) : null}
                  onChange={(date) => setNewJob((p) => ({ ...p, deadline: date?.toISOString() || '' }))}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </LocalizationProvider>
            </Grid>

            {/* Metadata */}
            <Grid size={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: '0.05em', mb: 1 }}>
                Metadata
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Urgent Position</InputLabel>
                    <Select label="Urgent Position" value={newJob.metadata.isUrgent ? 'yes' : 'no'}
                      onChange={(e) => setNewJob((p) => ({ ...p, metadata: { ...p.metadata, isUrgent: e.target.value === 'yes' } }))}>
                      <MenuItem value="yes">Yes</MenuItem>
                      <MenuItem value="no">No</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Featured Job</InputLabel>
                    <Select label="Featured Job" value={newJob.metadata.isFeatured ? 'yes' : 'no'}
                      onChange={(e) => setNewJob((p) => ({ ...p, metadata: { ...p.metadata, isFeatured: e.target.value === 'yes' } }))}>
                      <MenuItem value="yes">Yes</MenuItem>
                      <MenuItem value="no">No</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={12}>
                  <TextField
                    fullWidth
                    label="Tags (comma-separated)"
                    value={newJob.metadata.tags.join(', ')}
                    onChange={(e) => setNewJob((p) => ({ ...p, metadata: { ...p.metadata, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) } }))}
                    helperText="Enter tags separated by commas"
                  />
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => { setCreateDialogOpen(false); setNewJob(BLANK_JOB); }}>Cancel</Button>
          <Button onClick={handleCreateJob} variant="contained" sx={{ fontWeight: 600 }}>Create Job</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminJobs;
