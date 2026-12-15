import { GridColDef, GridRenderCellParams } from "@mui/x-data-grid";
import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import ReusableModal from "../../components/add/Add";
import DataTable from "../../components/dataTable/DataTable";
import "./users.scss";
import { useUserApi } from "../../hooks/useUserApi";
import { useQueryClient } from "@tanstack/react-query";
import VerificationModal from "../../components/verificationModal/VerificationModal";
import { User } from "@/types/user";
import {
  Button,
  Chip,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  SelectChangeEvent,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import HourglassEmptyOutlinedIcon from "@mui/icons-material/HourglassEmptyOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import SearchIcon from "@mui/icons-material/Search";

type StatusFilter = "all" | "pending" | "verified";

interface GridParams extends GridRenderCellParams {
  row: User;
}

const getInitials = (name?: string) => {
  if (!name?.trim()) return "U";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "U";
};

const formatDate = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const Users = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [open, setOpen] = useState(false);
  const [editData, setEditData] = useState<Record<string, any> | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [verificationModal, setVerificationModal] = useState({
    open: false,
    userId: null as string | null,
  });

  const queryClient = useQueryClient();
  const { getUsers, deleteUser, addUser, updateUser, verifyUser } = useUserApi();

  const handleVerificationClick = (userId: string) => {
    setVerificationModal({ open: true, userId });
  };

  const handleDeleteApi = async (id: string) => {
    try {
      await deleteUser.mutateAsync(id);
      toast.success("Deleted user successfully");
      queryClient.invalidateQueries({ queryKey: [] });
    } catch (error) {
      console.error("Error deleting user:", error);
      toast.error("Error deleting user");
    }
  };

  const handleAdd = async (data: Record<string, any>) => {
    try {
      if (editData) {
        await updateUser.mutateAsync({ id: editData._id, ...data });
        toast.success("User updated successfully");
      } else {
        if (
          data.password &&
          !/^(?=.*[A-Za-z])(?=.*\d).{8,128}$/.test(String(data.password))
        ) {
          toast.error(
            "Password must be 8–128 characters and include at least one letter and one number"
          );
          return;
        }
        await addUser.mutateAsync(data);
        toast.success("User added successfully");
      }
      queryClient.invalidateQueries({ queryKey: [] });
      setOpen(false);
      setEditData(null);
    } catch (error) {
      toast.error("Error processing user data");
    }
  };

  const handleEdit = (row: Record<string, any>) => {
    setEditData(row);
    setOpen(true);
  };

  const handleVerifyUser = async () => {
    try {
      if (verificationModal.userId) {
        await verifyUser.mutateAsync(verificationModal.userId);
        toast.success("User verified successfully");
        await queryClient.invalidateQueries({ queryKey: [] });
        await getUsers.refetch();
        setVerificationModal({ open: false, userId: null });
      }
    } catch (error) {
      console.error("Verification error:", error);
      toast.error("Error verifying user");
    }
  };

  const users = useMemo(() => {
    const list = (getUsers.data?.data || []).map((user) => ({
      ...user,
      id: user._id,
    }));

    return list.sort((a, b) => {
      if (!a.verified && b.verified) return -1;
      if (a.verified && !b.verified) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [getUsers.data?.data]);

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return users.filter((user) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "pending" && !user.verified) ||
        (statusFilter === "verified" && user.verified);

      if (!matchesStatus) return false;
      if (!query) return true;

      return [user.name, user.email, user.phone]
        .filter(Boolean)
        .some((value) => value!.toString().toLowerCase().includes(query));
    });
  }, [users, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    const verified = users.filter((user) => user.verified).length;
    return {
      total: users.length,
      verified,
      pending: users.length - verified,
    };
  }, [users]);

  const formFields = [
    { name: "name", label: "Name", type: "text" },
    { name: "email", label: "Email", type: "text" },
    { name: "phone", label: "Phone", type: "text" },
    { name: "verified", label: "Verified", type: "checkbox" },
  ];

  const columns: GridColDef[] = [
    {
      field: "name",
      headerName: "User",
      flex: 1.4,
      minWidth: 220,
      renderCell: (params: GridRenderCellParams) => (
        <div className="user-cell">
          <div className="user-avatar" aria-hidden>
            {params.row.img ? (
              <img src={params.row.img} alt="" />
            ) : (
              <span>{getInitials(params.row.name)}</span>
            )}
          </div>
          <div className="user-meta">
            <span className="user-name">{params.row.name || "Unnamed"}</span>
            <span className="user-email">{params.row.email || "No email"}</span>
          </div>
        </div>
      ),
    },
    {
      field: "phone",
      headerName: "Phone",
      flex: 0.9,
      minWidth: 140,
    },
    {
      field: "createdAt",
      headerName: "Joined",
      flex: 0.8,
      minWidth: 120,
      renderCell: (params: GridRenderCellParams) => (
        <span className="muted-cell">{formatDate(params.row.createdAt)}</span>
      ),
    },
    {
      field: "status",
      headerName: "Status",
      flex: 0.7,
      minWidth: 120,
      sortable: false,
      renderCell: (params: GridRenderCellParams) => {
        const isVerified = params.row.verified;
        return (
          <Chip
            size="small"
            label={isVerified ? "Verified" : "Pending"}
            className={`status-chip ${isVerified ? "verified" : "pending"}`}
            onClick={(e) => {
              e.stopPropagation();
              if (!isVerified) handleVerificationClick(params.row._id);
            }}
            clickable={!isVerified}
          />
        );
      },
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 110,
      sortable: false,
      disableColumnMenu: true,
      align: "center",
      headerAlign: "center",
      renderCell: (params: GridParams) => (
        <Stack direction="row" spacing={0.5} justifyContent="center">
          <Tooltip title="Edit user">
            <IconButton
              size="small"
              className="action-btn edit"
              onClick={(e) => {
                e.stopPropagation();
                handleEdit(params.row);
              }}
            >
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete user">
            <IconButton
              size="small"
              className="action-btn delete"
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteApi(params.row._id);
              }}
            >
              <DeleteOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  return (
    <div className="users">
      <div className="users-header">
        <div className="users-header__copy">
          <h1>Users</h1>
          <p>Manage accounts, review pending verifications, and keep member records up to date.</p>
        </div>
        <div className="users-header__actions">
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => getUsers.refetch()}
            disabled={getUsers.isFetching}
          >
            {getUsers.isFetching ? "Refreshing…" : "Refresh"}
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setEditData(null);
              setOpen(true);
            }}
          >
            Add User
          </Button>
        </div>
      </div>

      <div className="users-stats">
        <div className="stat-card">
          <div className="stat-card__icon total">
            <PeopleAltOutlinedIcon />
          </div>
          <div>
            <span className="stat-card__label">Total users</span>
            <strong className="stat-card__value">{stats.total}</strong>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card__icon pending">
            <HourglassEmptyOutlinedIcon />
          </div>
          <div>
            <span className="stat-card__label">Pending</span>
            <strong className="stat-card__value">{stats.pending}</strong>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card__icon verified">
            <VerifiedOutlinedIcon />
          </div>
          <div>
            <span className="stat-card__label">Verified</span>
            <strong className="stat-card__value">{stats.verified}</strong>
          </div>
        </div>
      </div>

      <div className="users-toolbar">
        <div className="users-toolbar__controls">
          <div className="search-field">
            <SearchIcon className="search-field__icon" />
            <input
              type="search"
              placeholder="Search by name, email, or phone"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search users"
            />
          </div>
          <FormControl size="small" className="status-filter">
            <InputLabel id="user-status-filter-label">Status</InputLabel>
            <Select
              labelId="user-status-filter-label"
              value={statusFilter}
              label="Status"
              onChange={(event: SelectChangeEvent<StatusFilter>) =>
                setStatusFilter(event.target.value as StatusFilter)
              }
            >
              <MenuItem value="all">All users</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="verified">Verified</MenuItem>
            </Select>
          </FormControl>
        </div>
        <Typography variant="body2" className="result-count">
          Showing {filteredUsers.length} of {stats.total}
        </Typography>
      </div>

      {isMobile ? (
        <div className="users-mobile-list">
          {getUsers.isLoading ? (
            <div className="empty-state">Loading users…</div>
          ) : filteredUsers.length === 0 ? (
            <div className="empty-state">No users match this filter.</div>
          ) : (
            filteredUsers.map((user) => (
              <article key={user._id} className="user-card">
                <div className="user-card__top">
                  <div className="user-cell">
                    <div className="user-avatar" aria-hidden>
                      {user.img ? (
                        <img src={user.img} alt="" />
                      ) : (
                        <span>{getInitials(user.name)}</span>
                      )}
                    </div>
                    <div className="user-meta">
                      <span className="user-name">{user.name || "Unnamed"}</span>
                      <span className="user-joined">Joined {formatDate(user.createdAt)}</span>
                    </div>
                  </div>
                  <Chip
                    size="small"
                    label={user.verified ? "Verified" : "Pending"}
                    className={`status-chip ${user.verified ? "verified" : "pending"}`}
                    onClick={() => {
                      if (!user.verified) handleVerificationClick(user._id);
                    }}
                    clickable={!user.verified}
                  />
                </div>

                <div className="user-card__details">
                  <div className="detail-row">
                    <EmailOutlinedIcon fontSize="small" />
                    <span>{user.email || "No email"}</span>
                  </div>
                  <div className="detail-row">
                    <PhoneOutlinedIcon fontSize="small" />
                    <span>{user.phone || "No phone"}</span>
                  </div>
                </div>

                <div className="user-card__actions">
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<EditOutlinedIcon />}
                    onClick={() => handleEdit(user)}
                  >
                    Edit
                  </Button>
                  <Button
                    size="small"
                    color="error"
                    variant="text"
                    startIcon={<DeleteOutlinedIcon />}
                    onClick={() => handleDeleteApi(user._id)}
                  >
                    Delete
                  </Button>
                </div>
              </article>
            ))
          )}
        </div>
      ) : (
        <div className="users-table">
          <DataTable
            slug="users"
            columns={columns}
            rows={filteredUsers}
            handleDeleteApi={handleDeleteApi}
            handleEdit={handleEdit}
            loading={getUsers.isLoading}
            getRowId={(row) => row._id}
            hideSearch
            rowHeight={72}
          />
        </div>
      )}

      <ReusableModal
        open={open}
        onClose={() => {
          setOpen(false);
          setEditData(null);
        }}
        onSubmit={handleAdd}
        initialData={editData || {}}
        fields={formFields}
        title={editData ? "Edit User" : "Add New User"}
      />
      <VerificationModal
        open={verificationModal.open}
        onClose={() => setVerificationModal({ open: false, userId: null })}
        onConfirm={handleVerifyUser}
      />
    </div>
  );
};

export default Users;
