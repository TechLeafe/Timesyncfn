import { useCallback, useEffect, useState } from "react";

  // MUI COMPONENTS
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  IconButton,
  InputAdornment,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import { CalendarHeart, Cake } from "lucide-react";

import {
  Add,
  Edit,
  Delete,
  CakeOutlined,
  Close,
  PersonOutlined,
  BadgeOutlined,
  Refresh,
  SendOutlined,
} from "@mui/icons-material";

import {
  getAllBirthdays,
  createBirthday,
  updateBirthday,
  deleteBirthday,
  type BirthdayCreation,
  type BirthdayPayload,
} from "../../services/birthdayCreationService";

import dayjs from "dayjs";

import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";

import "./BirthdayCreation.css";

const initialForm: BirthdayPayload = {
  employeeName: "",
  employeeId: "",
  dob: "",
};

// Get local date in YYYY-MM-DD format
const getToday = () => {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function BirthdayCreation() {
  const [birthdays, setBirthdays] = useState<BirthdayCreation[]>([]);

  const totalBirthdays = birthdays.length;

  const currentMonth = new Date().getMonth();

  const thisMonthBirthdays = birthdays.filter((birthday) => {
    const dob = new Date(birthday.dob);

    return !isNaN(dob.getTime()) && dob.getMonth() === currentMonth;
  }).length;
  const [open, setOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [form, setForm] = useState<BirthdayPayload>({
    ...initialForm,
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // FETCH ALL BIRTHDAY RECORDS
  const fetchBirthdays = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAllBirthdays();

      setBirthdays(response.data || []);
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to fetch birthday records",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBirthdays();
  }, [fetchBirthdays]);

  // OPEN CREATE POPUP
  const handleCreate = () => {
    setForm({ ...initialForm });
    setEditingId(null);
    setError("");
    setOpen(true);
  };

  // OPEN EDIT POPUP
  const handleEdit = (birthday: BirthdayCreation) => {
    setForm({
      employeeName: birthday.employeeName,
      employeeId: birthday.employeeId,
      dob: birthday.dob.substring(0, 10),
    });

    setEditingId(birthday.employeeId);
    setError("");
    setOpen(true);
  };

  // CLEAR FORM
  const handleClear = () => {
    setForm({ ...initialForm });
    setError("");
  };

  // HANDLE FORM INPUT
  const handleChange = (field: keyof BirthdayPayload, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // SAVE / UPDATE BIRTHDAY
  const handleSave = async () => {
    const employeeName = form.employeeName.trim();
    const employeeId = form.employeeId.trim();
    const dob = form.dob;

    if (!employeeName || !employeeId || !dob) {
      setError("Please fill all required fields");
      return;
    }

    if (dob > getToday()) {
      setError("Date of birth cannot be in the future");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload: BirthdayPayload = {
        employeeName,
        employeeId,
        dob,
      };

      if (editingId) {
        await updateBirthday(editingId, payload);

        setSuccess("Birthday updated successfully");
      } else {
        await createBirthday(payload);

        setSuccess("Birthday created successfully");
      }

      setOpen(false);
      setEditingId(null);
      setForm({ ...initialForm });

      await fetchBirthdays();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "Unable to save birthday details",
      );
    } finally {
      setSaving(false);
    }
  };

  // OPEN DELETE CONFIRMATION
  const handleDeleteClick = (employeeId: string) => {
    setSelectedId(employeeId);
    setDeleteOpen(true);
  };

  // DELETE BIRTHDAY
  const handleDelete = async () => {
    if (!selectedId) return;

    try {
      setSaving(true);

      await deleteBirthday(selectedId);

      setDeleteOpen(false);
      setSelectedId(null);

      setSuccess("Birthday deleted successfully");

      await fetchBirthdays();
    } catch (err: any) {
      setDeleteOpen(false);

      setError(err.response?.data?.message || "Unable to delete birthday");
    } finally {
      setSaving(false);
    }
  };

  // FORMAT DOB
  const formatDOB = (dob: string) => {
    if (!dob) return "-";

    const date = dob.substring(0, 10);
    const [year, month, day] = date.split("-");

    return `${day}-${month}-${year}`;
  };

  return (
    <Box className="birthday-page">
      {/* PAGE HEADER */}
      <Box className="birthday-header">
        {/* <Box>
          <Typography 
              variant="h5" 
              sx={{ fontWeight: 600 }}
          >
            Birthday Creation
          </Typography>

          <Typography variant="body2" color="text.secondary">
            Manage employee birthday details
          </Typography>
        </Box> */}

        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={handleCreate}
          className="birthday-create-btn"
        >
          Create Birthday
        </Button>
      </Box>

      {/* SUCCESS MESSAGE */}
      <Snackbar
        open={!!success}
        autoHideDuration={3000}
        onClose={() => setSuccess("")}
        anchorOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <Alert severity="success" onClose={() => setSuccess("")}>
          {success}
        </Alert>
      </Snackbar>

      {/* ERROR MESSAGE */}
      {error && !open && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {/* BIRTHDAY STATS */}
      <Box className="birthday-stats">
        {/* TOTAL BIRTHDAYS */}
        <Box className="birthday-stat-card birthday-total-card">
          <Box className="birthday-stat-heading">
            <Box className="birthday-stat-icon">
              <Cake size={25} strokeWidth={2} color="#d94c78" />
            </Box>
            <Typography className="birthday-stat-label">
              Total Birthdays
            </Typography>
          </Box>

          <Typography className="birthday-stat-value">
            {totalBirthdays}
          </Typography>

          <Typography className="birthday-stat-caption">
            Registered employees
          </Typography>
        </Box>

        {/* THIS MONTH */}
        <Box className="birthday-stat-card birthday-month-card">
          <Box className="birthday-stat-heading">
            <Box className="birthday-stat-icon">
              <CalendarHeart size={25} strokeWidth={2} color="#7955c7" />
            </Box>
            <Typography className="birthday-stat-label">This Month</Typography>
          </Box>

          <Typography className="birthday-stat-value">
            {thisMonthBirthdays}
          </Typography>

          <Typography className="birthday-stat-caption">
            Upcoming birthdays
          </Typography>
        </Box>
      </Box>

      {/* BIRTHDAY TABLE */}
      <TableContainer component={Paper} className="birthday-table-container">
        {loading ? (
          <Box className="birthday-loading" aria-hidden="true" />
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Employee Name</TableCell>
                <TableCell>Employee ID</TableCell>
                <TableCell>Date of Birth</TableCell>
                <TableCell align="center">Action</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {birthdays.length > 0 ? (
                birthdays.map((birthday) => (
                  <TableRow key={birthday._id} hover>
                    <TableCell>{birthday.employeeName}</TableCell>

                    <TableCell>{birthday.employeeId}</TableCell>

                    <TableCell>{formatDOB(birthday.dob)}</TableCell>

                    <TableCell align="center">
                      <IconButton
                        sx={{
                          color: "#016637",
                          "&:hover": {
                            backgroundColor: "rgba(1, 102, 55, 0.08)",
                          },
                        }}
                        onClick={() => handleEdit(birthday)}
                        title="Edit"
                      >
                        <Edit />
                      </IconButton>

                      <IconButton
                        sx={{
                          color: "#d32f2f",
                          "&:hover": {
                            backgroundColor: "rgba(211, 47, 47, 0.08)",
                          },
                        }}
                        onClick={() => handleDeleteClick(birthday.employeeId)}
                        title="Delete"
                      >
                        <Delete />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} align="center">
                    No birthday records found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </TableContainer>

      {/* CREATE / EDIT POPUP */}
      <Dialog
        open={open}
        onClose={() => !saving && setOpen(false)}
        fullWidth
        maxWidth="md"
        className="birthday-create-dialog"
        aria-labelledby="birthday-dialog-title"
      >
        <Box className="birthday-modal-layout">
          <Box className="birthday-art-panel">
            <span className="birthday-art-script">
              {editingId ? "Edit" : "Add"}
            </span>
            <Typography className="birthday-art-heading">Birthday</Typography>
            <Typography className="birthday-art-description">
              Celebrate the people who make our team special.
            </Typography>
            <span className="birthday-art-line" />
            <img
              src="/birthday-art.png"
              alt=""
              className="birthday-art-image"
            />
          </Box>
          <Box
            component="form"
            className="birthday-modal-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!saving) void handleSave();
            }}
          >
            <IconButton
              className="birthday-close-btn"
              aria-label="Close"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              <Close />
            </IconButton>
            <Box className="birthday-modal-heading">
              <Box className="birthday-heading-icon">
                <CakeOutlined />
              </Box>
              <Box>
                <Typography
                  id="birthday-dialog-title"
                  component="h2"
                  className="birthday-modal-title"
                >
                  {editingId ? "Edit Birthday" : "Create Birthday"}
                </Typography>
                <Typography className="birthday-modal-subtitle">
                  Add an employee’s birthday details.
                </Typography>
              </Box>
            </Box>
            <Box className="birthday-form-fields">
              <TextField
                label="Employee Name"
                fullWidth
                required
                disabled={saving}
                value={form.employeeName}
                onChange={(e) => handleChange("employeeName", e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <PersonOutlined />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <TextField
                label="Employee ID"
                fullWidth
                required
                disabled={saving}
                value={form.employeeId}
                onChange={(e) => handleChange("employeeId", e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <BadgeOutlined />
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DatePicker
                  label="Date of Birth"
                  value={form.dob ? dayjs(form.dob) : null}
                  onChange={(newValue) => {
                    handleChange(
                      "dob",
                      newValue && newValue.isValid()
                        ? newValue.format("YYYY-MM-DD")
                        : "",
                    );
                  }}
                  format="DD/MM/YYYY"
                  openTo="year"
                  views={["year", "month", "day"]}
                  disableFuture
                  disabled={saving}
                  slotProps={{
                    openPickerButton: {
                      title: "Show Date Picker",
                    },
                    textField: {
                      fullWidth: true,
                      required: true,
                      className: "birthday-dob-picker",
                      title: form.dob
                        ? undefined
                        : "Please fill out this field.",
                    },
                  }}
                />
              </LocalizationProvider>

              {error && <Alert severity="error">{error}</Alert>}
            </Box>
            <Box className="birthday-modal-actions">
              <Button
                type="button"
                variant="outlined"
                className="birthday-clear-btn"
                startIcon={<Refresh />}
                onClick={handleClear}
                disabled={saving}
              >
                Clear
              </Button>
              <Button
                type="submit"
                variant="contained"
                className="birthday-save-btn"
                disabled={saving}
                startIcon={!saving ? <SendOutlined /> : undefined}
              >
                {saving ? (
                  <CircularProgress size={20} color="inherit" />
                ) : editingId ? (
                  "Update"
                ) : (
                  "Save"
                )}
              </Button>
            </Box>
          </Box>
        </Box>
      </Dialog>

      {/* DELETE CONFIRMATION POPUP */}
      <Dialog
        open={deleteOpen}
        onClose={() => !saving && setDeleteOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        {/* <DialogTitle>
          Delete Birthday
        </DialogTitle> */}

        <DialogContent>
          <Typography>
            Are you sure you want to delete this birthday record?
          </Typography>

          <Typography
            sx={{
              fontWeight: 600,
              mt: 1,
            }}
          >
            Employee ID: {selectedId}
          </Typography>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteOpen(false)} disabled={saving}>
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDelete}
            disabled={saving}
          >
            {saving ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
