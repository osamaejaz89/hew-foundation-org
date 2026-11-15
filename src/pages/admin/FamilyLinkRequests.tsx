import React, { useCallback, useEffect, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Paper,
} from "@mui/material";
import { toast } from "react-toastify";
import { familyService } from "../../services/familyService";

type LinkRequest = {
  _id: string;
  relationshipType: string;
  status: string;
  createdAt?: string;
  userSnapshot?: {
    name?: string;
    email?: string;
    phone?: string;
    cnic?: string;
    gender?: string;
    dateOfBirth?: string;
  };
  requesterUserId?: { name?: string; email?: string; phone?: string } | string;
  linkedUserId?: { name?: string; email?: string; phone?: string } | string;
  familyId?: { familyCode?: string } | string;
};

const nameOf = (value: any, fallback = "—") => {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  return value.name || fallback;
};

const FamilyLinkRequests: React.FC = () => {
  const [rows, setRows] = useState<LinkRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const response = await familyService.getFamilyLinkRequests({
        status: "pending",
      });
      setRows(response?.data || []);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to load link requests"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (id: string) => {
    try {
      setBusyId(id);
      await familyService.approveFamilyLinkRequest(id);
      toast.success("Link approved. Member added to family heritage.");
      await load();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to approve request"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectId) return;
    try {
      setBusyId(rejectId);
      await familyService.rejectFamilyLinkRequest(rejectId, rejectReason);
      toast.success("Link request rejected");
      setRejectId(null);
      setRejectReason("");
      await load();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to reject request"
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        mb={3}
        gap={2}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Family Link Approvals
          </Typography>
          <Typography color="text.secondary">
            Approve registered-user links before they appear in Family Heritage.
          </Typography>
        </Box>
        <Button variant="outlined" onClick={load} disabled={loading}>
          Refresh
        </Button>
      </Stack>

      <Card>
        <CardContent>
          <TableContainer component={Paper} elevation={0}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Requested By</TableCell>
                  <TableCell>User To Link</TableCell>
                  <TableCell>Relationship</TableCell>
                  <TableCell>Family</TableCell>
                  <TableCell>Submitted</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6}>Loading...</TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6}>
                      No pending family link requests.
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow key={row._id} hover>
                      <TableCell>
                        <Typography fontWeight={600}>
                          {nameOf(row.requesterUserId)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {typeof row.requesterUserId === "object"
                            ? row.requesterUserId?.email ||
                              row.requesterUserId?.phone ||
                              ""
                            : ""}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography fontWeight={600}>
                          {row.userSnapshot?.name || nameOf(row.linkedUserId)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {[
                            row.userSnapshot?.phone,
                            row.userSnapshot?.email,
                            row.userSnapshot?.gender,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={row.relationshipType}
                          sx={{ textTransform: "capitalize" }}
                        />
                      </TableCell>
                      <TableCell>
                        {typeof row.familyId === "object"
                          ? row.familyId?.familyCode || "—"
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {row.createdAt
                          ? new Date(row.createdAt).toLocaleString()
                          : "—"}
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Button
                            size="small"
                            variant="contained"
                            disabled={busyId === row._id}
                            onClick={() => handleApprove(row._id)}
                          >
                            Approve
                          </Button>
                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            disabled={busyId === row._id}
                            onClick={() => setRejectId(row._id)}
                          >
                            Reject
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Dialog
        open={!!rejectId}
        onClose={() => {
          setRejectId(null);
          setRejectReason("");
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Reject link request</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            multiline
            minRows={3}
            margin="dense"
            label="Reason (optional)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setRejectId(null);
              setRejectReason("");
            }}
          >
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={handleReject}>
            Reject
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default FamilyLinkRequests;
