import React, { useMemo, useState, useEffect } from 'react';
import apiClient from '../../services/apiClient';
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
  Switch,
  FormControlLabel,
  Tooltip,
  Divider,
  Stack,
  Alert,
  CircularProgress,
  LinearProgress,
  Avatar,
  Skeleton,
  Tabs,
  Tab,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Visibility as VisibilityIcon,
  School as SchoolIcon,
  CheckCircleOutlined as ActiveIcon,
  PeopleOutlined as PeopleIcon,
  LockOpen as OpenIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import {
  createScholarship,
  updateScholarship,
  getScholarshipApplications,
  updateScholarshipApplicationStatus,
  getScholarshipStatistics,
} from '../../services/adminService';

interface Scholarship {
  _id: string;
  title: string;
  description: string;
  eligibility: string;
  coverage: string;
  deadline: string;
  amount: number;
  requirements: string[];
  status: string;
  maxApplicants: number;
  currentApplicants: number;
  isActive: boolean;
  metadata: {
    duration: string;
    renewable: boolean;
    minimumGPA: number;
    programs: string[];
    semesters: string[];
    priorityDeadline: string;
  };
}

interface ApiResponse {
  scholarships: Scholarship[];
  pagination: {
    total: number;
    page: number;
    pages: number;
  };
}

/** Dark admin shell → light page text; white cards → dark content text */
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

const STATUS_CHIP: Record<
  string,
  { bg: string; color: string; border: string }
> = {
  open: { bg: '#dcfce7', color: '#166534', border: '#86efac' },
  draft: { bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
  closed: { bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  approved: { bg: '#dcfce7', color: '#166534', border: '#86efac' },
  pending: { bg: '#fef3c7', color: '#92400e', border: '#fcd34d' },
  rejected: { bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  default: { bg: '#f1f5f9', color: '#334155', border: '#cbd5e1' },
};

const chipSx = (status: string) => {
  const tone = STATUS_CHIP[status.toLowerCase()] || STATUS_CHIP.default;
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
  '&:hover': {
    bgcolor: active ? '#1565c0' : '#e2e8f0',
  },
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

const AdminScholarships: React.FC = () => {
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedScholarship, setSelectedScholarship] = useState<Scholarship | null>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [scholarshipFilter, setScholarshipFilter] = useState('all');
  const [applicationFilter, setApplicationFilter] = useState('all');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    eligibility: '',
    coverage: '',
    amount: '',
    status: 'Open',
    requirements: [] as string[],
    deadline: null as Date | null,
    maxApplicants: 15,
    isActive: true,
    metadata: {
      duration: '',
      renewable: false,
      minimumGPA: 0,
      programs: [] as string[],
      semesters: [] as string[],
      priorityDeadline: '',
    },
  });

  const [newStatus, setNewStatus] = useState('');
  const [assignScholarshipId, setAssignScholarshipId] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const scholarshipsResponse = await apiClient.get<ApiResponse>('/scholarships');
      setScholarships(scholarshipsResponse.data.scholarships || []);

      const [applicationsResult, statisticsResult] = await Promise.allSettled([
        getScholarshipApplications({ page: 1, limit: 100 }),
        getScholarshipStatistics(),
      ]);

      if (applicationsResult.status === 'fulfilled') {
        setApplications(applicationsResult.value.data?.applications || []);
      } else {
        console.error('Error fetching applications:', applicationsResult.reason);
        setApplications([]);
      }

      if (statisticsResult.status === 'fulfilled') {
        setStatistics(statisticsResult.value.data || null);
      } else {
        setStatistics(null);
      }
    } catch (error) {
      console.error('Error fetching scholarships:', error);
      setError('Failed to fetch scholarships. Please try again later.');
      setScholarships([]);
      setApplications([]);
      setStatistics(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateScholarship = async () => {
    try {
      await createScholarship({
        ...formData,
        amount: Number(formData.amount),
        deadline: formData.deadline?.toISOString() || '',
        metadata: {
          ...formData.metadata,
          priorityDeadline: formData.metadata.priorityDeadline
            ? new Date(formData.metadata.priorityDeadline).toISOString()
            : '',
        },
      });
      setCreateDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error('Error creating scholarship:', error);
    }
  };

  const handleUpdateScholarship = async () => {
    if (!selectedScholarship) return;

    try {
      await updateScholarship(selectedScholarship._id, {
        ...formData,
        amount: Number(formData.amount),
        deadline: formData.deadline?.toISOString() || '',
        metadata: {
          ...formData.metadata,
          priorityDeadline: formData.metadata.priorityDeadline
            ? new Date(formData.metadata.priorityDeadline).toISOString()
            : '',
        },
      });
      setEditDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error('Error updating scholarship:', error);
    }
  };

  const handleUpdateApplicationStatus = async () => {
    if (!selectedApplication) return;

    try {
      const applicationId = selectedApplication._id || selectedApplication.id;
      const payload: { status: string; scholarshipId?: string } = {
        status: newStatus,
      };
      if (assignScholarshipId) {
        payload.scholarshipId = assignScholarshipId;
      }

      await updateScholarshipApplicationStatus(applicationId, payload);
      setStatusDialogOpen(false);
      setAssignScholarshipId('');
      fetchData();
    } catch (error) {
      console.error('Error updating application status:', error);
    }
  };

  const openApplicationDialog = (application: any) => {
    setSelectedApplication(application);
    setNewStatus(application.status || 'pending');
    const currentScholarshipId =
      application.scholarshipId?._id || application.scholarshipId || '';
    setAssignScholarshipId(currentScholarshipId ? String(currentScholarshipId) : '');
    setStatusDialogOpen(true);
  };

  const openEditDialog = (scholarship: Scholarship) => {
    setSelectedScholarship(scholarship);
    setFormData({
      title: scholarship.title,
      description: scholarship.description,
      eligibility: scholarship.eligibility,
      coverage: scholarship.coverage,
      amount: scholarship.amount.toString(),
      status: scholarship.status,
      requirements: scholarship.requirements,
      deadline: new Date(scholarship.deadline),
      maxApplicants: scholarship.maxApplicants,
      isActive: scholarship.isActive,
      metadata: scholarship.metadata,
    });
    setEditDialogOpen(true);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount: number | string | undefined | null) => {
    const value = typeof amount === 'string' ? Number(amount) : amount;
    if (value == null || Number.isNaN(value)) return '—';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatStatusLabel = (status: string) => {
    if (!status) return 'Unknown';
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  };

  const getApplicantFill = (current: number, max: number) => {
    if (!max || max <= 0) return 0;
    return Math.min(100, Math.round((current / max) * 100));
  };

  const getApplicantName = (application: any) =>
    application.applicantName ||
    `${application.firstName || ''} ${application.lastName || ''}`.trim() ||
    application.email ||
    '—';

  const activeCount = scholarships.filter((s) => s.isActive).length;
  const openCount = scholarships.filter((s) => s.status === 'Open').length;
  const applicantCount = statistics?.totalApplications ?? applications.length;

  const filteredScholarships = useMemo(() => {
    if (scholarshipFilter === 'all') return scholarships;
    if (scholarshipFilter === 'active') return scholarships.filter((s) => s.isActive);
    return scholarships.filter(
      (s) => s.status.toLowerCase() === scholarshipFilter.toLowerCase()
    );
  }, [scholarships, scholarshipFilter]);

  const filteredApplications = useMemo(() => {
    if (applicationFilter === 'all') return applications;
    return applications.filter(
      (a) => (a.status || '').toLowerCase() === applicationFilter.toLowerCase()
    );
  }, [applications, applicationFilter]);

  const applicationStatusCounts = useMemo(() => {
    const counts = { all: applications.length, pending: 0, approved: 0, rejected: 0 };
    applications.forEach((a) => {
      const key = (a.status || '').toLowerCase();
      if (key === 'pending' || key === 'approved' || key === 'rejected') {
        counts[key] += 1;
      }
    });
    return counts;
  }, [applications]);

  const scholarshipStatusCounts = useMemo(() => {
    return {
      all: scholarships.length,
      open: scholarships.filter((s) => s.status.toLowerCase() === 'open').length,
      draft: scholarships.filter((s) => s.status.toLowerCase() === 'draft').length,
      closed: scholarships.filter((s) => s.status.toLowerCase() === 'closed').length,
      active: scholarships.filter((s) => s.isActive).length,
    };
  }, [scholarships]);

  const stats = [
    {
      label: 'Total Scholarships',
      value: scholarships.length,
      icon: <SchoolIcon fontSize="small" />,
      accent: '#1976d2',
      soft: '#e3f2fd',
    },
    {
      label: 'Active Scholarships',
      value: activeCount,
      icon: <ActiveIcon fontSize="small" />,
      accent: '#2e7d32',
      soft: '#e8f5e9',
    },
    {
      label: 'Total Applicants',
      value: applicantCount,
      icon: <PeopleIcon fontSize="small" />,
      accent: '#0288d1',
      soft: '#e1f5fe',
    },
    {
      label: 'Open Scholarships',
      value: openCount,
      icon: <OpenIcon fontSize="small" />,
      accent: '#ed6c02',
      soft: '#fff3e0',
    },
  ];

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
      {/* Header — light text on dark shell */}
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
            sx={{
              fontWeight: 700,
              color: COLORS.pageTitle,
              fontSize: { xs: '1.5rem', md: '1.75rem' },
              lineHeight: 1.25,
              mb: 0.5,
            }}
          >
            Scholarships
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: COLORS.pageMuted, maxWidth: 520 }}
          >
            Manage scholarship programs and review applicant submissions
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
              '&:hover': {
                borderColor: COLORS.pageTitle,
                bgcolor: 'rgba(255,255,255,0.08)',
              },
            }}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={() => setCreateDialogOpen(true)}
            sx={{
              fontWeight: 600,
              textTransform: 'none',
              px: 2,
              boxShadow: 'none',
              '&:hover': { boxShadow: 'none' },
            }}
          >
            Create Scholarship
          </Button>
        </Stack>
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setError(null)}
        >
          {error}
        </Alert>
      )}

      {/* Stats — equal-width full row */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: '1fr 1fr',
            md: 'repeat(4, minmax(0, 1fr))',
          },
          gap: 1.5,
          width: '100%',
          mb: 2,
        }}
      >
        {stats.map((stat) => (
          <Card
            key={stat.label}
            elevation={0}
            sx={{ ...cardSurfaceSx, width: '100%', minWidth: 0 }}
          >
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
                <Typography
                  variant="caption"
                  sx={{
                    color: COLORS.textMuted,
                    fontWeight: 600,
                    letterSpacing: '0.02em',
                    display: 'block',
                    mb: 0.5,
                  }}
                >
                  {stat.label}
                </Typography>
                {loading ? (
                  <Skeleton width={40} height={32} />
                ) : (
                  <Typography
                    sx={{
                      fontSize: '1.5rem',
                      fontWeight: 700,
                      color: COLORS.text,
                      lineHeight: 1.2,
                    }}
                  >
                    {stat.value}
                  </Typography>
                )}
              </Box>
              <Avatar
                sx={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  bgcolor: stat.soft,
                  color: stat.accent,
                }}
              >
                {stat.icon}
              </Avatar>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Main content panel with tabs — fills remaining viewport */}
      <Card
        elevation={0}
        sx={{
          ...cardSurfaceSx,
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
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
            onChange={(_, value) => setActiveTab(value)}
            sx={{
              minHeight: 56,
              height: 56,
              '& .MuiTabs-flexContainer': {
                gap: 0.5,
                height: 56,
                alignItems: 'center',
              },
              '& .MuiTabs-scroller': { height: 56 },
              '& .MuiTab-root': {
                minHeight: 56,
                height: 56,
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.9rem',
                color: COLORS.textMuted,
                px: 2,
                py: 0,
              },
              '& .Mui-selected': { color: `${COLORS.text} !important` },
              '& .MuiTabs-indicator': {
                height: 3,
                borderRadius: '3px 3px 0 0',
                bgcolor: '#1976d2',
              },
            }}
          >
            <Tab
              label={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <span>Programs</span>
                  <Chip
                    label={scholarships.length}
                    size="small"
                    sx={{
                      height: 22,
                      minWidth: 28,
                      fontWeight: 700,
                      fontSize: '0.7rem',
                      bgcolor: activeTab === 0 ? '#e3f2fd' : '#f1f5f9',
                      color: activeTab === 0 ? '#1565c0' : COLORS.textMuted,
                    }}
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
                    sx={{
                      height: 22,
                      minWidth: 28,
                      fontWeight: 700,
                      fontSize: '0.7rem',
                      bgcolor: activeTab === 1 ? '#e3f2fd' : '#f1f5f9',
                      color: activeTab === 1 ? '#1565c0' : COLORS.textMuted,
                    }}
                  />
                </Stack>
              }
            />
          </Tabs>

          {/* Filter chips — same vertical center as tabs */}
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            flexWrap="wrap"
            alignItems="center"
            justifyContent={{ xs: 'flex-start', md: 'flex-end' }}
            sx={{
              minHeight: { xs: 'auto', md: 56 },
              py: { xs: 1, md: 0 },
              flexShrink: 0,
            }}
          >
            {activeTab === 0
              ? (
                  [
                    { key: 'all', label: 'All', count: scholarshipStatusCounts.all },
                    { key: 'open', label: 'Open', count: scholarshipStatusCounts.open },
                    { key: 'active', label: 'Active', count: scholarshipStatusCounts.active },
                    { key: 'closed', label: 'Closed', count: scholarshipStatusCounts.closed },
                  ] as const
                ).map((item) => (
                  <Chip
                    key={item.key}
                    clickable
                    label={`${item.label} (${item.count})`}
                    onClick={() => setScholarshipFilter(item.key)}
                    sx={filterChipSx(scholarshipFilter === item.key)}
                  />
                ))
              : (
                  [
                    { key: 'all', label: 'All', count: applicationStatusCounts.all },
                    { key: 'pending', label: 'Pending', count: applicationStatusCounts.pending },
                    { key: 'approved', label: 'Approved', count: applicationStatusCounts.approved },
                    { key: 'rejected', label: 'Rejected', count: applicationStatusCounts.rejected },
                  ] as const
                ).map((item) => (
                  <Chip
                    key={item.key}
                    clickable
                    label={`${item.label} (${item.count})`}
                    onClick={() => setApplicationFilter(item.key)}
                    sx={filterChipSx(applicationFilter === item.key)}
                  />
                ))}
          </Stack>
        </Box>

        {/* Programs table */}
        {activeTab === 0 && (
          <TableContainer sx={{ width: '100%', flex: 1, minHeight: 0 }}>
            {loading ? (
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <CircularProgress size={36} />
                <Typography
                  variant="body2"
                  sx={{ mt: 2, color: COLORS.textMuted }}
                >
                  Loading scholarships…
                </Typography>
              </Box>
            ) : filteredScholarships.length === 0 ? (
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <SchoolIcon sx={{ fontSize: 40, color: '#cbd5e1', mb: 1 }} />
                <Typography sx={{ color: COLORS.textMuted, mb: 2 }}>
                  No scholarships found for this filter.
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={() => setCreateDialogOpen(true)}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  Create Scholarship
                </Button>
              </Box>
            ) : (
              <Table sx={{ minWidth: 720 }} size="medium">
                <TableHead>
                  <TableRow>
                    <TableCell sx={tableHeaderCellSx}>Title</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Amount</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Deadline</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Status</TableCell>
                    <TableCell sx={tableHeaderCellSx}>Applicants</TableCell>
                    <TableCell sx={{ ...tableHeaderCellSx, textAlign: 'right' }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredScholarships.map((scholarship) => {
                    const fill = getApplicantFill(
                      scholarship.currentApplicants,
                      scholarship.maxApplicants
                    );
                    return (
                      <TableRow
                        key={scholarship._id}
                        hover
                        sx={{
                          '&:hover': { bgcolor: `${COLORS.rowHover} !important` },
                          '&:last-child td': { borderBottom: 0 },
                        }}
                      >
                        <TableCell sx={tableBodyCellSx}>
                          <Typography
                            variant="body2"
                            sx={{ fontWeight: 600, color: COLORS.text }}
                          >
                            {scholarship.title}
                          </Typography>
                          {!scholarship.isActive && (
                            <Typography
                              variant="caption"
                              sx={{ color: COLORS.textMuted }}
                            >
                              Inactive
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell sx={tableBodyCellSx}>
                          <Typography
                            variant="body2"
                            sx={{ fontWeight: 700, color: COLORS.text }}
                          >
                            {formatCurrency(scholarship.amount)}
                          </Typography>
                        </TableCell>
                        <TableCell sx={tableBodyCellSx}>
                          <Typography
                            variant="body2"
                            sx={{ color: COLORS.textMuted }}
                          >
                            {formatDate(scholarship.deadline)}
                          </Typography>
                        </TableCell>
                        <TableCell sx={tableBodyCellSx}>
                          <Chip
                            label={formatStatusLabel(scholarship.status)}
                            size="small"
                            sx={chipSx(scholarship.status)}
                          />
                        </TableCell>
                        <TableCell sx={{ ...tableBodyCellSx, minWidth: 130 }}>
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 600,
                              color: COLORS.text,
                              mb: 0.5,
                            }}
                          >
                            {scholarship.currentApplicants}/{scholarship.maxApplicants}
                          </Typography>
                          <LinearProgress
                            variant="determinate"
                            value={fill}
                            sx={{
                              height: 5,
                              borderRadius: 3,
                              bgcolor: '#e2e8f0',
                              '& .MuiLinearProgress-bar': {
                                bgcolor: fill >= 90 ? '#ed6c02' : '#1976d2',
                                borderRadius: 3,
                              },
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ ...tableBodyCellSx, textAlign: 'right' }}>
                          <Stack
                            direction="row"
                            spacing={0.75}
                            justifyContent="flex-end"
                            alignItems="center"
                          >
                            <Tooltip title="View details">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setSelectedScholarship(scholarship);
                                  setDetailsDialogOpen(true);
                                }}
                                sx={{
                                  width: 34,
                                  height: 34,
                                  color: COLORS.textMuted,
                                  border: `1px solid ${COLORS.cardBorder}`,
                                  borderRadius: 1.5,
                                  '&:hover': {
                                    color: '#1976d2',
                                    borderColor: '#90caf9',
                                    bgcolor: '#e3f2fd',
                                  },
                                }}
                              >
                                <VisibilityIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Edit">
                              <IconButton
                                size="small"
                                onClick={() => openEditDialog(scholarship)}
                                sx={{
                                  width: 34,
                                  height: 34,
                                  color: '#1976d2',
                                  border: '1px solid #90caf9',
                                  borderRadius: 1.5,
                                  bgcolor: '#e3f2fd',
                                  '&:hover': { bgcolor: '#bbdefb' },
                                }}
                              >
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </TableContainer>
        )}

        {/* Applications table */}
        {activeTab === 1 && (
          <TableContainer sx={{ width: '100%', flex: 1, minHeight: 0 }}>
            <Table sx={{ minWidth: 800 }} size="medium">
              <TableHead>
                <TableRow>
                  <TableCell sx={tableHeaderCellSx}>Applicant</TableCell>
                  <TableCell sx={tableHeaderCellSx}>Email</TableCell>
                  <TableCell sx={tableHeaderCellSx}>Scholarship</TableCell>
                  <TableCell sx={tableHeaderCellSx}>Applied</TableCell>
                  <TableCell sx={tableHeaderCellSx}>Status</TableCell>
                  <TableCell sx={{ ...tableHeaderCellSx, textAlign: 'right' }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredApplications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                      <PeopleIcon sx={{ fontSize: 40, color: '#cbd5e1', mb: 1 }} />
                      <Typography sx={{ color: COLORS.textMuted }}>
                        No applications found for this filter.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredApplications.map((application) => (
                    <TableRow
                      key={application._id || application.id}
                      hover
                      sx={{
                        '&:hover': { bgcolor: `${COLORS.rowHover} !important` },
                        '&:last-child td': { borderBottom: 0 },
                      }}
                    >
                      <TableCell sx={tableBodyCellSx}>
                        <Stack direction="row" spacing={1.25} alignItems="center">
                          <Avatar
                            sx={{
                              width: 34,
                              height: 34,
                              bgcolor: '#e3f2fd',
                              color: '#1565c0',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                            }}
                          >
                            {getApplicantName(application).charAt(0).toUpperCase()}
                          </Avatar>
                          <Typography
                            variant="body2"
                            sx={{ fontWeight: 600, color: COLORS.text }}
                          >
                            {getApplicantName(application)}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell sx={tableBodyCellSx}>
                        <Typography
                          variant="body2"
                          sx={{ color: COLORS.textMuted }}
                        >
                          {application.email || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={tableBodyCellSx}>
                        <Typography
                          variant="body2"
                          sx={{ color: COLORS.text, fontWeight: 500 }}
                        >
                          {application.scholarshipTitle ||
                            application.scholarshipId?.title ||
                            'Unassigned'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={tableBodyCellSx}>
                        <Typography
                          variant="body2"
                          sx={{ color: COLORS.textMuted }}
                        >
                          {application.createdAt
                            ? formatDate(application.createdAt)
                            : '—'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={tableBodyCellSx}>
                        <Chip
                          label={formatStatusLabel(application.status)}
                          size="small"
                          sx={chipSx(application.status)}
                        />
                      </TableCell>
                      <TableCell sx={{ ...tableBodyCellSx, textAlign: 'right' }}>
                        <Button
                          variant="contained"
                          size="small"
                          disableElevation
                          onClick={() => openApplicationDialog(application)}
                          sx={{
                            textTransform: 'none',
                            fontWeight: 600,
                            borderRadius: 1.5,
                            px: 1.75,
                            height: 32,
                          }}
                        >
                          Update Status
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Scholarship Details Dialog */}
      <Dialog
        open={detailsDialogOpen}
        onClose={() => setDetailsDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2, color: COLORS.text } }}
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1, color: COLORS.text }}>
          Scholarship Details
        </DialogTitle>
        <DialogContent>
          {selectedScholarship && (
            <Box sx={{ mt: 1 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', sm: 'center' }}
                spacing={1}
                mb={1}
              >
                <Typography variant="h6" sx={{ fontWeight: 600, color: COLORS.text }}>
                  {selectedScholarship.title}
                </Typography>
                <Chip
                  label={formatStatusLabel(selectedScholarship.status)}
                  size="small"
                  sx={chipSx(selectedScholarship.status)}
                />
              </Stack>

              <Divider sx={{ my: 2 }} />

              <Typography
                variant="subtitle2"
                sx={{ color: COLORS.textMuted }}
                gutterBottom
              >
                Description
              </Typography>
              <Typography paragraph sx={{ color: COLORS.text }}>
                {selectedScholarship.description}
              </Typography>

              <Typography
                variant="subtitle2"
                sx={{ color: COLORS.textMuted }}
                gutterBottom
              >
                Eligibility
              </Typography>
              <Typography paragraph sx={{ color: COLORS.text }}>
                {selectedScholarship.eligibility}
              </Typography>

              <Typography
                variant="subtitle2"
                sx={{ color: COLORS.textMuted }}
                gutterBottom
              >
                Coverage
              </Typography>
              <Typography paragraph sx={{ color: COLORS.text }}>
                {selectedScholarship.coverage}
              </Typography>

              <Grid container spacing={2} sx={{ mt: 0.5 }}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="subtitle2" sx={{ color: COLORS.textMuted }}>
                    Amount
                  </Typography>
                  <Typography sx={{ fontWeight: 600, color: COLORS.text }}>
                    {formatCurrency(selectedScholarship.amount)}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="subtitle2" sx={{ color: COLORS.textMuted }}>
                    Deadline
                  </Typography>
                  <Typography sx={{ fontWeight: 600, color: COLORS.text }}>
                    {formatDate(selectedScholarship.deadline)}
                  </Typography>
                </Grid>
              </Grid>

              <Typography
                variant="subtitle2"
                sx={{ color: COLORS.textMuted, mt: 2 }}
                gutterBottom
              >
                Requirements
              </Typography>
              <Box sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {selectedScholarship.requirements.map((req, index) => (
                  <Chip key={index} label={req} size="small" />
                ))}
              </Box>

              <Typography
                variant="subtitle2"
                sx={{ color: COLORS.textMuted }}
                gutterBottom
              >
                Additional Information
              </Typography>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" sx={{ color: COLORS.text }}>
                    Duration: {selectedScholarship.metadata.duration}
                  </Typography>
                  <Typography variant="body2" sx={{ color: COLORS.text }}>
                    Renewable:{' '}
                    {selectedScholarship.metadata.renewable ? 'Yes' : 'No'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: COLORS.text }}>
                    Minimum GPA: {selectedScholarship.metadata.minimumGPA}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Typography variant="body2" sx={{ color: COLORS.text }}>
                    Priority Deadline:{' '}
                    {formatDate(selectedScholarship.metadata.priorityDeadline)}
                  </Typography>
                </Grid>
              </Grid>

              <Typography
                variant="subtitle2"
                sx={{ color: COLORS.textMuted, mt: 2 }}
                gutterBottom
              >
                Eligible Programs
              </Typography>
              <Box sx={{ mb: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {selectedScholarship.metadata.programs.map((program, index) => (
                  <Chip key={index} label={program} variant="outlined" size="small" />
                ))}
              </Box>

              <Typography
                variant="subtitle2"
                sx={{ color: COLORS.textMuted }}
                gutterBottom
              >
                Available Semesters
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {selectedScholarship.metadata.semesters.map((semester, index) => (
                  <Chip key={index} label={semester} variant="outlined" size="small" />
                ))}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDetailsDialogOpen(false)}>Close</Button>
          {selectedScholarship && (
            <Button
              variant="contained"
              startIcon={<EditIcon />}
              onClick={() => {
                setDetailsDialogOpen(false);
                openEditDialog(selectedScholarship);
              }}
            >
              Edit
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Create/Edit Scholarship Dialog */}
      <Dialog
        open={createDialogOpen || editDialogOpen}
        onClose={() => {
          setCreateDialogOpen(false);
          setEditDialogOpen(false);
        }}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2, color: COLORS.text } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: COLORS.text }}>
          {createDialogOpen ? 'Create Scholarship' : 'Edit Scholarship'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid size={12}>
              <TextField
                fullWidth
                label="Title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </Grid>
            <Grid size={12}>
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={4}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </Grid>
            <Grid size={12}>
              <TextField
                fullWidth
                label="Eligibility"
                multiline
                rows={2}
                value={formData.eligibility}
                onChange={(e) =>
                  setFormData({ ...formData, eligibility: e.target.value })
                }
              />
            </Grid>
            <Grid size={12}>
              <TextField
                fullWidth
                label="Coverage"
                multiline
                rows={2}
                value={formData.coverage}
                onChange={(e) =>
                  setFormData({ ...formData, coverage: e.target.value })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Amount (USD)"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Max Applicants"
                type="number"
                value={formData.maxApplicants}
                onChange={(e) =>
                  setFormData({ ...formData, maxApplicants: Number(e.target.value) })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Duration"
                value={formData.metadata.duration}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    metadata: { ...formData.metadata, duration: e.target.value },
                  })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Minimum GPA"
                type="number"
                value={formData.metadata.minimumGPA}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    metadata: {
                      ...formData.metadata,
                      minimumGPA: Number(e.target.value),
                    },
                  })
                }
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <DatePicker
                  label="Deadline"
                  value={formData.deadline}
                  onChange={(date) => setFormData({ ...formData, deadline: date })}
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </LocalizationProvider>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <LocalizationProvider dateAdapter={AdapterDateFns}>
                <DatePicker
                  label="Priority Deadline"
                  value={
                    formData.metadata.priorityDeadline
                      ? new Date(formData.metadata.priorityDeadline)
                      : null
                  }
                  onChange={(date) =>
                    setFormData({
                      ...formData,
                      metadata: {
                        ...formData.metadata,
                        priorityDeadline: date?.toISOString() || '',
                      },
                    })
                  }
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </LocalizationProvider>
            </Grid>
            <Grid size={12}>
              <FormControl fullWidth>
                <InputLabel>Programs</InputLabel>
                <Select
                  multiple
                  value={formData.metadata.programs}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      metadata: {
                        ...formData.metadata,
                        programs: e.target.value as string[],
                      },
                    })
                  }
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  <MenuItem value="Computer Science">Computer Science</MenuItem>
                  <MenuItem value="Software Engineering">Software Engineering</MenuItem>
                  <MenuItem value="Data Science">Data Science</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={12}>
              <FormControl fullWidth>
                <InputLabel>Semesters</InputLabel>
                <Select
                  multiple
                  value={formData.metadata.semesters}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      metadata: {
                        ...formData.metadata,
                        semesters: e.target.value as string[],
                      },
                    })
                  }
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  <MenuItem value="Fall 2024">Fall 2024</MenuItem>
                  <MenuItem value="Spring 2025">Spring 2025</MenuItem>
                  <MenuItem value="Fall 2025">Fall 2025</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.metadata.renewable}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        metadata: {
                          ...formData.metadata,
                          renewable: e.target.checked,
                        },
                      })
                    }
                  />
                }
                label="Renewable"
              />
            </Grid>
            <Grid size={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.isActive}
                    onChange={(e) =>
                      setFormData({ ...formData, isActive: e.target.checked })
                    }
                  />
                }
                label="Active"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => {
              setCreateDialogOpen(false);
              setEditDialogOpen(false);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={
              createDialogOpen ? handleCreateScholarship : handleUpdateScholarship
            }
          >
            {createDialogOpen ? 'Create' : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Update Application Status Dialog */}
      <Dialog
        open={statusDialogOpen}
        onClose={() => setStatusDialogOpen(false)}
        PaperProps={{
          sx: {
            borderRadius: 2,
            minWidth: { xs: '90%', sm: 420 },
            color: COLORS.text,
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: COLORS.text }}>
          Update Application
        </DialogTitle>
        <DialogContent>
          {selectedApplication && (
            <Typography
              variant="body2"
              sx={{ mt: 1, mb: 1, color: COLORS.textMuted }}
            >
              {getApplicantName(selectedApplication)} ({selectedApplication.email})
            </Typography>
          )}
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Scholarship</InputLabel>
            <Select
              label="Scholarship"
              value={assignScholarshipId}
              onChange={(e) => setAssignScholarshipId(e.target.value)}
            >
              <MenuItem value="">
                <em>Unassigned</em>
              </MenuItem>
              {scholarships.map((scholarship) => (
                <MenuItem key={scholarship._id} value={scholarship._id}>
                  {scholarship.title}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Status</InputLabel>
            <Select
              label="Status"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="approved">Approved</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setStatusDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleUpdateApplicationStatus}
            variant="contained"
            color="primary"
            disabled={
              !newStatus ||
              !(
                assignScholarshipId ||
                selectedApplication?.scholarshipId?._id ||
                selectedApplication?.scholarshipId
              )
            }
          >
            Update
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminScholarships;
