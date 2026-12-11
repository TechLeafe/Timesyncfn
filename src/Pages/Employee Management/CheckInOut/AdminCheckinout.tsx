import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Menu,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import SwapHorizOutlinedIcon from "@mui/icons-material/SwapHorizOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import LoginOutlinedIcon from "@mui/icons-material/LoginOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import PeopleOutlineOutlinedIcon from "@mui/icons-material/PeopleOutlineOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import EventBusyOutlinedIcon from "@mui/icons-material/EventBusyOutlined";
import FilterListRoundedIcon from "@mui/icons-material/FilterListRounded";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

import api from "../../../api/axiosInstance";
import { notifyAttendanceUpdated } from "../../../utils/attendanceEvents";
import { downloadExcelFile } from "../../../utils/excel";
import "./AdminCheckinout.css";

/* =========================================
   TYPES
========================================= */

interface AttendanceRecord {
  _id: string;
  day: string;
  user_id: string;
  employeeId: string;
  email: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  totalWorkingSeconds: number | null;
  actualWorkingSeconds?: number;
  requestedPermissionHours?: number;
  approvedPermissionRequestedHours?: number;
  approvedPermissionHours?: number;
  permissionStatus?: string | null;
  totalCreditedWorkingSeconds?: number;
  monthlyPermissionAllowanceHours?: number;
  monthlyPermissionUsedHours?: number;
  monthlyPermissionRemainingHours?: number;
  employeeName?: string;
  permissionRequests?: {
    totalHours: number;
    status: string;
  }[];
  attendanceStatus?: string;
  approvalStatus?: "Pending" | "Approved" | "Rejected";
}

type AttendanceStatus =
  | "Checked In"
  | "Checked Out"
  | "Not Checked In";

type AttendanceCorrectionStatus =
  | "Absent"
  | "Present"
  | "Half-Day Present"
  | "Pending"
  | "Late Present"
  | "Present Late"
  | "Early Departure"
  | "In Progress";

const ATTENDANCE_CORRECTION_STATUSES: AttendanceCorrectionStatus[] = [
  "Absent",
  "Present",
  "Half-Day Present",
  "Pending",
  "Late Present",
  "Present Late",
  "Early Departure",
  "In Progress",
];

const getAllowedCorrectionStatuses = (
  currentStatus: string,
  attendanceDate?: string,
): AttendanceCorrectionStatus[] => {
  switch (currentStatus) {
    case "Absent":
      return ["Present"];
    case "Present":
      return ["Absent"];
    case "Half-Day Present":
      return ["Present"];
    case "Pending":
      return ["Present", "Absent"];
    case "Late Present":
    case "Present Late":
    case "Early Departure":
      return ["Present"];
    case "In Progress":
      return attendanceDate && attendanceDate < getTodayDateString()
        ? ["Present", "Absent"]
        : [];
    default:
      return [];
  }
};

const isAttendanceCorrectionStatus = (
  status: string
): status is AttendanceCorrectionStatus =>
  ATTENDANCE_CORRECTION_STATUSES.includes(
    status as AttendanceCorrectionStatus
  );

const canCorrectAttendance = (
  status?: string,
  attendanceDate?: string,
): boolean =>
  typeof status === "string" &&
  getAllowedCorrectionStatuses(status, attendanceDate).length > 0;

interface AttendanceApiResponse {
  success?: boolean;
  message?: string;
  data?: AttendanceRecord[];
}

interface AttendanceCorrectionResponse {
  success?: boolean;
  message?: string;
  data?: AttendanceRecord;
}

type AttendanceCardField = {
  label: string;
  value: string;
};

type AttendanceFilterField =
  | "date"
  | "employeeId"
  | "email"
  | "checkIn"
  | "checkOut";

type AttendanceFilter = {
  field: AttendanceFilterField;
  value: string;
};

/* =========================================
   HELPERS
========================================= */

const getTodayDateString = (): string => {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const shouldShowCorrectionAction = (
  record: AttendanceRecord
): boolean =>
  canCorrectAttendance(record.attendanceStatus, record.day.slice(0, 10)) ||
  record.day.slice(0, 10) < getTodayDateString();

const formatDateTime = (
  value: string | null
): string => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatDay = (value: string): string => {
  if (!value) return "-";

  const datePart = value.match(/^\d{4}-\d{2}-\d{2}/)?.[0];

  if (!datePart) {
    return value;
  }

  const [year, month, day] = datePart.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDuration = (
  totalSeconds: number | null
): string => {
  if (
    totalSeconds === null ||
    totalSeconds === undefined ||
    !Number.isFinite(totalSeconds)
  ) {
    return "-";
  }

  const safeSeconds = Math.max(0, totalSeconds);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);

  return `${hours}h ${minutes}m`;
};

const formatPermissionHours = (hours?: number): string =>
  formatDuration(
    Number.isFinite(hours) ? Number(hours) * 3600 : null
  );

const formatPermissionRequests = (
  requests?: AttendanceRecord["permissionRequests"]
): string =>
  requests?.length
    ? requests
        .map(
          (request) =>
            `${formatPermissionHours(request.totalHours)} ${request.status}`
        )
        .join(", ")
    : "-";

const attendanceStatus = (
  record: AttendanceRecord
): AttendanceStatus => {
  if (record.checkInTime && record.checkOutTime) {
    return "Checked Out";
  }

  if (record.checkInTime) {
    return "Checked In";
  }

  return "Not Checked In";
};

const statusPillClass = (
  status: AttendanceStatus
): string => {
  if (status === "Checked Out") {
    return "admin-checkinout__status-pill--out";
  }

  if (status === "Checked In") {
    return "admin-checkinout__status-pill--in";
  }

  return "admin-checkinout__status-pill--none";
};

const getErrorMessage = (
  error: unknown,
  fallback: string
): string => {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
          };
        };
      }
    ).response;

    if (response?.data?.message) {
      return response.data.message;
    }
  }

  return error instanceof Error ? error.message : fallback;
};

const getAttendanceRecords = (
  response: {
    data: AttendanceApiResponse | AttendanceRecord[];
  }
): AttendanceRecord[] => {
  const body = response.data;

  if (Array.isArray(body)) {
    return body;
  }

  if (body.success === false) {
    throw new Error(
      body.message || "Unable to retrieve attendance data."
    );
  }

  if (!Array.isArray(body.data)) {
    throw new Error("Invalid attendance API response.");
  }

  return body.data;
};

/* =========================================
   MAIN COMPONENT
========================================= */

function AdminCheckinout() {
  const [selectedDate, setSelectedDate] = useState(
    getTodayDateString
  );

  const [dailyRecords, setDailyRecords] = useState<
    AttendanceRecord[]
  >([]);

  const [historyRecords, setHistoryRecords] = useState<
    AttendanceRecord[]
  >([]);

  const [dailyLoading, setDailyLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);

  const [dailyError, setDailyError] = useState("");
  const [historyError, setHistoryError] = useState("");

  const [dailyRefresh, setDailyRefresh] = useState(0);
  const [historyRefresh, setHistoryRefresh] = useState(0);

  const [correctionEmployee, setCorrectionEmployee] =
    useState<AttendanceRecord | null>(null);
  const [correctionDate, setCorrectionDate] = useState("");
  const [correctionRecord, setCorrectionRecord] =
    useState<AttendanceRecord | null>(null);
  const [correctionCurrentStatus, setCorrectionCurrentStatus] =
    useState<AttendanceCorrectionStatus | "">("");
  const [correctionNewStatus, setCorrectionNewStatus] =
    useState<AttendanceCorrectionStatus | "">("");
  const [correctionReasonKey, setCorrectionReasonKey] = useState(0);
  const [correctionReasonRequired, setCorrectionReasonRequired] =
    useState(false);
  const correctionReasonRef = useRef("");
  const [correctionLoading, setCorrectionLoading] = useState(false);
  const [correctionSaving, setCorrectionSaving] = useState(false);
  const [correctionError, setCorrectionError] = useState("");
  const [correctionMessage, setCorrectionMessage] = useState("");

  const handleCorrectionReasonChange = useCallback((reason: string) => {
    correctionReasonRef.current = reason;
  }, []);

  const openCorrection = useCallback((record: AttendanceRecord) => {
    setCorrectionEmployee(record);
    setCorrectionDate(record.day.slice(0, 10));
    setCorrectionRecord(record);
    setCorrectionLoading(false);
    const currentStatus = record.attendanceStatus;
    if (currentStatus && isAttendanceCorrectionStatus(currentStatus)) {
      setCorrectionCurrentStatus(currentStatus);
      setCorrectionNewStatus(
        getAllowedCorrectionStatuses(
          currentStatus,
          record.day.slice(0, 10),
        )[0] || ""
      );
    } else {
      setCorrectionCurrentStatus("");
      setCorrectionNewStatus("");
    }
    correctionReasonRef.current = "";
    setCorrectionReasonKey((key) => key + 1);
    setCorrectionReasonRequired(false);
    setCorrectionError("");
    setCorrectionMessage("");
  }, []);

  useEffect(() => {
    if (!correctionEmployee || !correctionDate) {
      setCorrectionRecord(null);
      setCorrectionLoading(false);
      return;
    }

    let cancelled = false;
    const fetchSelectedAttendance = async () => {
      setCorrectionLoading(true);
      setCorrectionError("");
      setCorrectionRecord(null);

      try {
        const response = await api.post<AttendanceApiResponse>(
          "/attendance/employee",
          {
            user_id: correctionEmployee.user_id,
            date: correctionDate,
          }
        );
        const record = getAttendanceRecords(response).find(
          (attendance) => attendance.day.slice(0, 10) === correctionDate
        );

        if (!cancelled) {
          setCorrectionRecord(record || null);
          const currentStatus = record?.attendanceStatus;
          if (currentStatus && isAttendanceCorrectionStatus(currentStatus)) {
            setCorrectionCurrentStatus(currentStatus);
            setCorrectionNewStatus(
              getAllowedCorrectionStatuses(
                currentStatus,
                correctionDate,
              )[0] || ""
            );
          } else {
            setCorrectionCurrentStatus("");
            setCorrectionNewStatus("");
          }
          if (!record) {
            setCorrectionError(
              "No attendance record exists for this employee and date."
            );
          }
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setCorrectionError(
            getErrorMessage(error, "Unable to load attendance for this date.")
          );
        }
      } finally {
        if (!cancelled) setCorrectionLoading(false);
      }
    };

    void fetchSelectedAttendance();

    return () => {
      cancelled = true;
    };
  }, [correctionEmployee, correctionDate]);

  const saveAttendanceCorrection = async () => {
    const cleanReason = correctionReasonRef.current.trim();
    if (!cleanReason) {
      setCorrectionReasonRequired(true);
      return;
    }
    setCorrectionReasonRequired(false);

    const parsedDate = new Date(`${correctionDate}T00:00:00.000Z`);
    const isValidDate =
      /^\d{4}-\d{2}-\d{2}$/.test(correctionDate) &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().startsWith(correctionDate);
    if (
      !correctionEmployee?.user_id ||
      !correctionEmployee.employeeId ||
      !correctionRecord ||
      correctionRecord.user_id !== correctionEmployee.user_id ||
      correctionRecord.day.slice(0, 10) !== correctionDate ||
      !isValidDate ||
      correctionRecord.attendanceStatus !== correctionCurrentStatus ||
      !isAttendanceCorrectionStatus(correctionCurrentStatus) ||
      !isAttendanceCorrectionStatus(correctionNewStatus) ||
      !getAllowedCorrectionStatuses(
        correctionCurrentStatus,
        correctionDate,
      ).includes(correctionNewStatus)
    ) {
      setCorrectionError(
        "Select a valid employee, attendance date, status, and correction reason."
      );
      return;
    }

    setCorrectionSaving(true);
    setCorrectionError("");

    try {
      const response = await api.post<AttendanceCorrectionResponse>(
        "/attendance/correct",
        {
          user_id: correctionEmployee.user_id,
          date: correctionDate,
          currentStatus: correctionCurrentStatus,
          attendanceStatus: correctionNewStatus,
          reason: cleanReason,
        }
      );
      const updatedRecord = response.data?.data;
      if (
        response.data?.success !== true ||
        !updatedRecord ||
        typeof updatedRecord.day !== "string" ||
        updatedRecord.user_id !== correctionEmployee.user_id ||
        updatedRecord.day.slice(0, 10) !== correctionDate ||
        updatedRecord.attendanceStatus !== correctionNewStatus
      ) {
        throw new Error(
          response.data?.message || "Unable to save attendance correction."
        );
      }

      setHistoryRecords((records) =>
        records.map((record) =>
          record.user_id === correctionEmployee.user_id &&
          record.day.slice(0, 10) === correctionDate
            ? {
                ...record,
                ...updatedRecord,
                attendanceStatus: correctionNewStatus,
              }
            : record
        )
      );
      setDailyRecords((records) =>
        records.map((record) =>
          record.user_id === correctionEmployee.user_id &&
          record.day.slice(0, 10) === correctionDate
            ? {
                ...record,
                ...updatedRecord,
                attendanceStatus: correctionNewStatus,
              }
            : record
        )
      );

      setCorrectionEmployee(null);
      setCorrectionMessage("Attendance updated successfully");
      setHistoryRefresh((value) => value + 1);
      if (correctionDate === selectedDate) {
        setDailyRefresh((value) => value + 1);
      }
      notifyAttendanceUpdated({
        userId: correctionEmployee.user_id,
        date: correctionDate,
      });
    } catch (error: unknown) {
      setCorrectionError(
        getErrorMessage(error, "Unable to save attendance correction.")
      );
    } finally {
      setCorrectionSaving(false);
    }
  };

  /* =========================================
     DAILY ATTENDANCE
  ========================================= */

  useEffect(() => {
    let cancelled = false;

    const fetchDailyAttendance = async () => {
      if (!selectedDate) {
        setDailyRecords([]);
        setDailyError("Please select a date.");
        setDailyLoading(false);
        return;
      }

      setDailyLoading(true);
      setDailyError("");

      try {
        const response = await api.post<
          AttendanceApiResponse
        >("/attendance/daily", {
          user_id: "",
          date: selectedDate,
        });

        const records = getAttendanceRecords(response);

        if (!cancelled) {
          setDailyRecords(records);
        }
      } catch (error) {
        if (!cancelled) {
          setDailyRecords([]);
          setDailyError(
            getErrorMessage(
              error,
              "Unable to load daily attendance."
            )
          );
        }
      } finally {
        if (!cancelled) {
          setDailyLoading(false);
        }
      }
    };

    void fetchDailyAttendance();

    return () => {
      cancelled = true;
    };
  }, [selectedDate, dailyRefresh]);

  /* =========================================
     ATTENDANCE HISTORY
  ========================================= */

  useEffect(() => {
    let cancelled = false;

    const fetchHistory = async () => {
      setHistoryLoading(true);
      setHistoryError("");

      try {
        const response = await api.post<
          AttendanceApiResponse
        >("/attendance/history", {
          user_id: "",
          date: "",
        });

        const records = getAttendanceRecords(response);

        const sortedRecords = [...records].sort(
          (a, b) => {
            const dayOrder = (b.day || "").localeCompare(
              a.day || ""
            );

            if (dayOrder !== 0) {
              return dayOrder;
            }

            return (b.checkInTime || "").localeCompare(
              a.checkInTime || ""
            );
          }
        );

        if (!cancelled) {
          setHistoryRecords(sortedRecords);
        }
      } catch (error) {
        if (!cancelled) {
          setHistoryRecords([]);
          setHistoryError(
            getErrorMessage(
              error,
              "Unable to load attendance history."
            )
          );
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    };

    void fetchHistory();

    return () => {
      cancelled = true;
    };
  }, [historyRefresh]);

  /* =========================================
     DAILY SUMMARY
  ========================================= */

  const dailySummary = useMemo(() => {
  const checkedIn = dailyRecords.filter(
    (record) => attendanceStatus(record) === "Checked In"
  ).length;

  const checkedOut = dailyRecords.filter(
    (record) => attendanceStatus(record) === "Checked Out"
  ).length;

  const notCheckedIn = dailyRecords.filter(
    (record) => attendanceStatus(record) === "Not Checked In"
  ).length;

  const notCheckedOut = dailyRecords.filter(
    (record) =>
      Boolean(record.checkInTime) && !record.checkOutTime
  ).length;

  return {
    total: dailyRecords.length,
    checkedIn,
    checkedOut,
    notCheckedIn,
    notCheckedOut,
  };
}, [dailyRecords]);

  /* =========================================
     PAGE
  ========================================= */

  return (
    <Box className="admin-checkinout">

      {/* DATE BANNER */}

      {/* <Box className="admin-checkinout__date-banner">
        <Box className="admin-checkinout__date-banner-icon">
          <CalendarTodayOutlinedIcon />
        </Box>

        <Box>
          <Typography className="admin-checkinout__date-label">
            Daily Attendance
          </Typography>

          <Typography className="admin-checkinout__date-value">
            {formatDay(selectedDate)}
          </Typography>
        </Box>

        <Tooltip title="Refresh daily attendance">
          <span className="admin-checkinout__refresh-holder">
            <IconButton
              className="admin-checkinout__refresh-button"
              aria-label="Refresh daily attendance"
              disabled={dailyLoading}
              onClick={() =>
                setDailyRefresh((value) => value + 1)
              }
            >
              <RefreshRoundedIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Box> */}

      {/* DAILY ERROR */}

      {dailyError && (
        <Alert
          severity="error"
          className="admin-checkinout__alert"
          action={
            <Button
              color="inherit"
              size="small"
              disabled={dailyLoading}
              onClick={() =>
                setDailyRefresh((value) => value + 1)
              }
            >
              Retry
            </Button>
          }
        >
          {dailyError}
        </Alert>
      )}

      {/* DAILY SUMMARY */}

      <Box className="admin-checkinout__stats">
        <StatCard
          label="Total Records"
          value={
            dailyLoading || dailyError
              ? null
              : dailySummary.total
          }
          icon={<PeopleOutlineOutlinedIcon />}
          tone="green"
        />

        <StatCard
          label="Checked In"
          value={
            dailyLoading || dailyError
              ? null
              : dailySummary.checkedIn
          }
          icon={<LoginOutlinedIcon />}
          tone="blue"
        />

        <StatCard
          label="Checked Out"
          value={
            dailyLoading || dailyError
              ? null
              : dailySummary.checkedOut
          }
          icon={<LogoutOutlinedIcon />}
          tone="purple"
        />

        <StatCard
          label="Not Checked In"
          value={
            dailyLoading || dailyError
              ? null
              : dailySummary.notCheckedIn
          }
          icon={<EventBusyOutlinedIcon />}
          tone="amber"
        />
        
        <StatCard
          label="Not Checked Out"
          value={
            dailyLoading || dailyError
            ? null
            : dailySummary.notCheckedOut
          }
          icon={<AccessTimeOutlinedIcon />}
          tone="orange"
        />

      </Box>

      {/* PREVIOUS DAY ATTENDANCE APPROVAL */}
      {/* <Paper
        elevation={0}
        className="admin-checkinout__section"
        sx={{ p: 2 }}
      >
        <Box className="admin-checkinout__section-heading">
          <Box>
            <Typography className="admin-checkinout__section-title">
              Previous Day Attendance Approval
            </Typography>
            <Typography className="admin-checkinout__section-subtitle">
              Review attendance calculated after the workday is complete.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            startIcon={<RefreshRoundedIcon />}
            disabled={approvalLoading}
            onClick={() => setHistoryRefresh((value) => value + 1)}
          >
            Refresh
          </Button>
        </Box>

        {approvalError && (
          <Alert severity="error" sx={{ mt: 1 }}>
            {approvalError}
          </Alert>
        )}

        {approvalLoading ? (
          <Box className="admin-checkinout__empty">
            <CircularProgress size={24} />
            <Typography>Loading pending approvals...</Typography>
          </Box>
        ) : approvalRecords.length === 0 ? (
          <Box className="admin-checkinout__empty">
            <Typography>No attendance approvals are pending.</Typography>
          </Box>
        ) : (
          <TableContainer sx={{ mt: 1 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Employee ID</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Check In</TableCell>
                  <TableCell>Hours</TableCell>
                  <TableCell>Suggested Status</TableCell>
                  <TableCell align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {approvalRecords.map((record) => (
                  <TableRow key={record._id}>
                    <TableCell>{formatDay(record.day)}</TableCell>
                    <TableCell>{record.employeeId}</TableCell>
                    <TableCell>{record.email}</TableCell>
                    <TableCell>
                      {formatDateTime(record.checkInTime)}
                    </TableCell>
                    <TableCell>
                      {formatDuration(record.totalWorkingSeconds)}
                    </TableCell>
                    <TableCell>
                      {record.attendanceStatus || "Pending"}
                    </TableCell>
                    <TableCell align="right">
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "flex-end",
                          gap: 1,
                        }}
                      >
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          disabled={Boolean(reviewingId)}
                          onClick={() =>
                            void handleAttendanceReview(record, "Approved")
                          }
                        >
                          {reviewingId === record._id
                            ? "Saving..."
                            : "Approve"}
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          disabled={Boolean(reviewingId)}
                          onClick={() =>
                            void handleAttendanceReview(record, "Rejected")
                          }
                        >
                          Reject
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>*/}

      {/* DAILY RECORDS */}

      <AttendanceSection
        title="Daily Attendance Records"
        subtitle="Check-in, check-out, and recorded working hours for the selected day."
        records={dailyRecords}
        loading={dailyLoading}
        error={dailyError}
        showDay={false}
        selectedDate={selectedDate}
        onSelectedDateChange={setSelectedDate}
        emptyMessage="No attendance records found for this date."
      />

      {/* HISTORY HEADER */}

      <Box className="admin-checkinout__history-header">
        <Box className="admin-checkinout__heading">
          <Box className="admin-checkinout__heading-icon">
            <HistoryOutlinedIcon />
          </Box>

          <Box className="admin-checkinout__heading-text">
            <Typography
              component="h2"
              className="admin-checkinout__title"
            >
              Attendance History
            </Typography>

            <Typography className="admin-checkinout__subtitle">
              Review recorded employee attendance
              across all available dates.
            </Typography>
          </Box>
        </Box>

        <Button
          variant="outlined"
          className="admin-checkinout__history-refresh"
          startIcon={<RefreshRoundedIcon />}
          disabled={historyLoading}
          onClick={() =>
            setHistoryRefresh((value) => value + 1)
          }
        >
          Refresh
        </Button>
      </Box>

      {historyError && (
        <Alert
          severity="error"
          className="admin-checkinout__alert"
          action={
            <Button
              color="inherit"
              size="small"
              disabled={historyLoading}
              onClick={() =>
                setHistoryRefresh((value) => value + 1)
              }
            >
              Retry
            </Button>
          }
        >
          {historyError}
        </Alert>
      )}

      {correctionMessage && (
        <Alert
          severity="success"
          className="admin-checkinout__alert"
          onClose={() => setCorrectionMessage("")}
        >
          {correctionMessage}
        </Alert>
      )}

      {/* HISTORY */}

      <AttendanceSection
        title="All Attendance History"
        subtitle="Latest recorded attendance dates are displayed first."
        records={historyRecords}
        loading={historyLoading}
        error={historyError}
        showDay
        emptyMessage="No attendance history found."
        onCorrect={openCorrection}
      />

      <Dialog
        open={Boolean(correctionEmployee)}
        onClose={() => {
          if (!correctionSaving) setCorrectionEmployee(null);
        }}
        transitionDuration={100}
        fullWidth
        maxWidth={false}
        className="admin-checkinout__correction-dialog"
        slotProps={{
          paper: { className: "admin-checkinout__correction-paper" },
        }}
        aria-labelledby="attendance-correction-title"
      >
        <DialogTitle
          id="attendance-correction-title"
          className="admin-checkinout__correction-header"
        >
          <span className="admin-checkinout__correction-heading-copy">
            {/* <img
              className="admin-checkinout__correction-brand"
              src="/hrms%20logo%20v%201.6.jpg"
              alt="HRMS TimeSync"
            /> */}
            <span className="admin-checkinout__correction-title">
              Employee Attendance
            </span>
            <span className="admin-checkinout__correction-subtitle">
              Update attendance status for the selected employee
            </span>
          </span>
          <span className="admin-checkinout__correction-header-art" aria-hidden="true">
            <CalendarMonthOutlinedIcon />
          </span>
          <IconButton
            className="admin-checkinout__correction-close"
            aria-label="Close attendance correction"
            onClick={() => {
              if (!correctionSaving) setCorrectionEmployee(null);
            }}
            disabled={correctionSaving}
          >
            <CloseOutlinedIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent className="admin-checkinout__correction-content">
          {correctionEmployee && (
            <Box className="admin-checkinout__correction-form">
              <Box className="admin-checkinout__correction-employee">
                <span className="admin-checkinout__correction-employee-icon">
                  <PersonOutlineOutlinedIcon />
                </span>
                <span className="admin-checkinout__correction-employee-copy">
                  <Typography className="admin-checkinout__correction-employee-label">
                    Employee
                  </Typography>
                  <Typography className="admin-checkinout__correction-employee-name">
                    {correctionEmployee.employeeName || correctionEmployee.employeeId}
                  </Typography>
                </span>
                <span className="admin-checkinout__correction-employee-id">
                  <CalendarMonthOutlinedIcon />
                  <span>
                    <span className="admin-checkinout__correction-employee-id-label">
                      Employee ID
                    </span>
                    <span className="admin-checkinout__correction-employee-id-value">
                      {correctionEmployee.employeeId}
                    </span>
                  </span>
                </span>
              </Box>
              <Box className="admin-checkinout__correction-field-row">
                <span className="admin-checkinout__correction-field-icon">
                  <CalendarMonthOutlinedIcon />
                </span>
                <TextField
                  className="admin-checkinout__correction-field admin-checkinout__correction-date"
                  label="Attendance Date"
                  type="date"
                  value={correctionDate}
                  onChange={(event) => setCorrectionDate(event.target.value)}
                  required
                  fullWidth
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Box>
              {correctionLoading ? (
                <Box className="admin-checkinout__correction-feedback">
                  <CircularProgress size={18} />
                  <Typography>Fetching attendance status...</Typography>
                </Box>
              ) : correctionError ? (
                <Alert severity="error">{correctionError}</Alert>
              ) : correctionRecord ? (
                <>
                  {canCorrectAttendance(
                    correctionRecord.attendanceStatus,
                    correctionRecord.day.slice(0, 10),
                  ) ? (
                    <>
                      <Box className="admin-checkinout__correction-status-row">
                        <Box className="admin-checkinout__correction-field-row admin-checkinout__correction-status-field">
                          <span className="admin-checkinout__correction-field-icon">
                            <EventAvailableOutlinedIcon />
                          </span>
                          <TextField
                            className="admin-checkinout__correction-field"
                            label="Current Attendance Status"
                            disabled
                            select
                            value={correctionCurrentStatus}
                            onChange={(event) => {
                              const status = event.target.value;
                              if (isAttendanceCorrectionStatus(status)) {
                                setCorrectionCurrentStatus(status);
                                setCorrectionNewStatus(
                                  getAllowedCorrectionStatuses(
                                    status,
                                    correctionDate,
                                  )[0] || ""
                                );
                              }
                            }}
                            fullWidth
                          >
                            {ATTENDANCE_CORRECTION_STATUSES.map((status) => (
                              <MenuItem key={status} value={status}>
                                {status}
                              </MenuItem>
                            ))}
                          </TextField>
                        </Box>
                        <span
                          className="admin-checkinout__correction-swap-icon"
                          aria-hidden="true"
                        >
                          <SwapHorizOutlinedIcon />
                        </span>
                        <Box className="admin-checkinout__correction-status-target">
                          <TextField
                            className="admin-checkinout__correction-field"
                            label="Change Attendance Status"
                            select
                            value={correctionNewStatus}
                            onChange={(event) => {
                              const status = event.target.value;
                              if (
                                isAttendanceCorrectionStatus(status) &&
                                getAllowedCorrectionStatuses(
                                  correctionCurrentStatus,
                                  correctionDate,
                                ).includes(status)
                              ) {
                                setCorrectionNewStatus(status);
                              }
                            }}
                            fullWidth
                          >
                            {ATTENDANCE_CORRECTION_STATUSES.map((status) => (
                              <MenuItem
                                key={status}
                                value={status}
                                disabled={
                                  !getAllowedCorrectionStatuses(
                                    correctionCurrentStatus,
                                    correctionDate,
                                  ).includes(status)
                                }
                              >
                                {status}
                              </MenuItem>
                            ))}
                          </TextField>
                        </Box>
                      </Box>
                      <Box className="admin-checkinout__correction-field-row admin-checkinout__correction-reason-row">
                        <span className="admin-checkinout__correction-field-icon admin-checkinout__correction-reason-icon">
                          <DescriptionOutlinedIcon />
                        </span>
                        <AttendanceCorrectionReasonField
                          key={correctionReasonKey}
                          onChange={handleCorrectionReasonChange}
                          showRequiredError={correctionReasonRequired}
                        />
                      </Box>
                      {/* <Box
                        className="admin-checkinout__correction-preview"
                        role="status"
                        aria-live="polite"
                      >
                        <CheckCircleRoundedIcon className="admin-checkinout__correction-preview-icon" />
                        <span className="admin-checkinout__correction-preview-copy">
                          <Typography className="admin-checkinout__correction-preview-title">
                            Attendance will be updated!
                          </Typography>
                          <Typography className="admin-checkinout__correction-preview-description">
                            The attendance status will be changed from{" "}
                            <span className="admin-checkinout__correction-preview-status admin-checkinout__correction-preview-status--current">
                              {correctionCurrentStatus}
                            </span>{" "}
                            to{" "}
                            <span className="admin-checkinout__correction-preview-status admin-checkinout__correction-preview-status--new">
                              {correctionNewStatus}
                            </span>
                          </Typography>
                        </span>
                      </Box> */}
                    </>
                  ) : (
                    <Alert
                      severity="info"
                      className="admin-checkinout__correction-alert"
                    >
                      Attendance status "
                      {correctionRecord.attendanceStatus || "Unknown"}" cannot
                      be corrected.
                    </Alert>
                  )}
                </>
              ) : null}
            </Box>
          )}
        </DialogContent>
        <DialogActions className="admin-checkinout__correction-actions">
          <Button
            className="admin-checkinout__correction-cancel"
            onClick={() => setCorrectionEmployee(null)}
            disabled={correctionSaving}
          >
            Cancel
          </Button>
          <Button
            className="admin-checkinout__correction-save"
            variant="contained"
            onClick={() => void saveAttendanceCorrection()}
            disabled={
              correctionSaving ||
              correctionLoading ||
              !correctionRecord
            }
          >
            <SaveOutlinedIcon />
            {correctionSaving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

/* =========================================
   SUMMARY CARD
========================================= */

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number | null;
  icon: ReactNode;
  tone: "green" | "blue" | "purple" | "amber" | "orange";
}) {
  return (
    <Paper
      elevation={0}
      className={`admin-checkinout__stat-card admin-checkinout__stat--${tone}`}
    >
      <Box className="admin-checkinout__stat-content">
        <Box className="admin-checkinout__stat-text">
          <Typography className="admin-checkinout__stat-label">
            {label}
          </Typography>

          <Typography className="admin-checkinout__stat-value">
            {value === null ? "—" : value}
          </Typography>
        </Box>

        <Box className="admin-checkinout__stat-icon">
          {icon}
        </Box>
      </Box>
    </Paper>
  );
}

/* =========================================
   STATUS PILL
========================================= */

function StatusPill({
  record,
}: {
  record: AttendanceRecord;
}) {
  const status = attendanceStatus(record);

  return (
    <span
      className={`admin-checkinout__status-pill ${statusPillClass(
        status
      )}`}
    >
      <span className="admin-checkinout__status-dot" />
      {status}
    </span>
  );
}

/* =========================================
   ATTENDANCE TABLE / MOBILE CARDS
========================================= */

const AttendanceCorrectionReasonField = memo(function AttendanceCorrectionReasonField({
  onChange,
  showRequiredError,
}: {
  onChange: (reason: string) => void;
  showRequiredError: boolean;
}) {
  const [reason, setReason] = useState("");
  const isReasonMissing = showRequiredError && !reason.trim();

  return (
    <TextField
      className="admin-checkinout__correction-field admin-checkinout__correction-reason"
      label="Reason for Attendance Correction"
      value={reason}
      onChange={(event) => {
        setReason(event.target.value);
        onChange(event.target.value);
      }}
      required
      error={isReasonMissing}
      multiline
      minRows={3}
      fullWidth
      slotProps={{ htmlInput: { maxLength: 1000 } }}
      helperText={
        isReasonMissing
          ? "Reason is required."
          : `${reason.length}/1000`
      }
    />
  );
});

const AttendanceSection = memo(function AttendanceSection({
  title,
  subtitle,
  records,
  loading,
  error,
  showDay,
  selectedDate,
  onSelectedDateChange,
  emptyMessage,
  onCorrect,
}: {
  title: string;
  subtitle: string;
  records: AttendanceRecord[];
  loading: boolean;
  error: string;
  showDay: boolean;
  selectedDate?: string;
  onSelectedDateChange?: (date: string) => void;
  emptyMessage: string;
  onCorrect?: (record: AttendanceRecord) => void;
}) {
  const [filterAnchor, setFilterAnchor] =
    useState<HTMLElement | null>(null);
  const [filterField, setFilterField] =
    useState<AttendanceFilterField>(
      showDay ? "date" : "employeeId"
    );
  const [filterInputKey, setFilterInputKey] = useState(0);
  const filterValueRef = useRef("");
  const [appliedFilter, setAppliedFilter] =
    useState<AttendanceFilter>({
      field: showDay ? "date" : "employeeId",
      value: "",
    });

  const filterOptions: {
    field: AttendanceFilterField;
    label: string;
  }[] = showDay
    ? [
        { field: "date", label: "Date" },
        { field: "employeeId", label: "Employee ID" },
        { field: "email", label: "Email" },
      ]
    : [
        { field: "employeeId", label: "Employee ID" },
        { field: "email", label: "Email" },
      ];

  const filteredRecords = useMemo(() => {
    const term = appliedFilter.value.trim().toLowerCase();
    if (!term) return records;

    return records.filter((record) => {
      const value = {
        date: record.day?.slice(0, 10) || "",
        employeeId: record.employeeId || "",
        email: record.email || "",
        checkIn: formatDateTime(record.checkInTime),
        checkOut: formatDateTime(record.checkOutTime),
      }[appliedFilter.field];

      return value.toLowerCase().includes(term);
    });
  }, [appliedFilter, records]);

  const downloadAttendanceExcel = () => {
    const headers = [
      ...(showDay ? ["Date"] : []),
      "Employee ID",
      "Employee Name",
      "Email",
      "Check In",
      "Check Out",
      "Working Hours",
      "Requested Permission",
      "Permission Requests",
      "Permission Status",
      "Approved Permission",
      "Eligible Permission",
      "Credited Working Hours",
      "Monthly Allowance",
      "Monthly Used",
      "Monthly Remaining",
      "Final Attendance Status",
      "Approval Status",
    ];
    const rows = [
      headers,
      ...filteredRecords.map((record) => [
        ...(showDay ? [formatDay(record.day)] : []),
        record.employeeId || "-",
        record.employeeName || "-",
        record.email || "-",
        formatDateTime(record.checkInTime),
        formatDateTime(record.checkOutTime),
        formatDuration(record.actualWorkingSeconds ?? record.totalWorkingSeconds),
        formatPermissionHours(record.requestedPermissionHours),
        formatPermissionRequests(record.permissionRequests),
        record.permissionStatus || "-",
        formatPermissionHours(record.approvedPermissionRequestedHours),
        formatPermissionHours(record.approvedPermissionHours),
        formatDuration(record.totalCreditedWorkingSeconds ?? null),
        formatPermissionHours(record.monthlyPermissionAllowanceHours),
        formatPermissionHours(record.monthlyPermissionUsedHours),
        formatPermissionHours(record.monthlyPermissionRemainingHours),
        record.attendanceStatus || "Pending",
        record.approvalStatus || "-",
      ]),
    ];

    downloadExcelFile({
      rows,
      fileName: showDay
        ? "attendance-history.xlsx"
        : "daily-attendance.xlsx",
      sheetName: showDay ? "Attendance History" : "Daily Attendance",
      columnWidths: showDay
        ? [18, 18, 24, 32, 18, 18, 18, 16, 28, 20, 18, 18, 18, 18, 18, 18, 22, 18]
        : [18, 24, 32, 18, 18, 18, 16, 28, 20, 18, 18, 18, 18, 18, 18, 22, 18],
    });
  };

  const applyFilter = () => {
    setAppliedFilter({
      field: filterField,
      value: filterValueRef.current,
    });
    setFilterAnchor(null);
  };

  const clearFilter = () => {
    filterValueRef.current = "";
    setFilterInputKey((key) => key + 1);
    setAppliedFilter({ field: filterField, value: "" });
    setFilterAnchor(null);
  };

  return (
    <Paper
      elevation={0}
      className="admin-checkinout__section"
    >
      <Box className="admin-checkinout__section-heading">
        <Box className="admin-checkinout__section-heading-copy">
          <Typography className="admin-checkinout__section-title">
            {title}
          </Typography>

          <Typography className="admin-checkinout__section-subtitle">
            {subtitle}
          </Typography>
        </Box>

        <Box className="admin-checkinout__section-actions">
          {!showDay && selectedDate !== undefined && onSelectedDateChange && (
            <label className="admin-checkinout__date-field admin-checkinout__date-field--inline">
              {/* <span>Select Date</span> */}
              <input
                type="date"
                value={selectedDate}
                onChange={(event) => onSelectedDateChange(event.target.value)}
                aria-label="Select attendance date"
              />
            </label>
          )}
          <Button
            variant="outlined"
            className="admin-checkinout__filter-button"
            startIcon={<FilterListRoundedIcon />}
            aria-haspopup="menu"
            aria-expanded={Boolean(filterAnchor)}
            onClick={(event) => setFilterAnchor(event.currentTarget)}
          >
            Filter
          </Button>
          <Menu
            anchorEl={filterAnchor}
            open={Boolean(filterAnchor)}
            onClose={() => setFilterAnchor(null)}
            slotProps={{ paper: { sx: { minWidth: 250, p: 1 } } }}
          >
            <Typography
              variant="subtitle2"
              sx={{ px: 1.5, py: 1, fontWeight: 700 }}
            >
              Filter By
            </Typography>
            {filterOptions.map(({ field, label }) => (
              <MenuItem
                key={field}
                selected={filterField === field}
                onClick={() => setFilterField(field)}
              >
                {label}
              </MenuItem>
            ))}
            <Box
              sx={{ p: 1.5, width: 270 }}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <TextField
                key={filterInputKey}
                fullWidth
                size="small"
                type={filterField === "date" ? "date" : "text"}
                label={filterField === "date" ? undefined : "Search"}
                defaultValue={filterValueRef.current}
                onChange={(event) => {
                  filterValueRef.current = event.target.value;
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") applyFilter();
                }}
                slotProps={
                  filterField === "date"
                    ? { inputLabel: { shrink: true } }
                    : undefined
                }
              />
              <Box className="admin-checkinout__filter-actions">
                <Button
                  variant="outlined"
                  className="admin-checkinout__filter-clear"
                  onClick={clearFilter}
                >
                  Clear
                </Button>
                <Button
                  variant="contained"
                  className="admin-checkinout__filter-apply"
                  onClick={applyFilter}
                >
                  Apply
                </Button>
              </Box>
            </Box>
          </Menu>
          <Button
            variant="outlined"
            className="admin-checkinout__excel-button"
            startIcon={<FileDownloadOutlinedIcon />}
            disabled={loading || Boolean(error)}
            onClick={downloadAttendanceExcel}
          >
            Download
          </Button>
        {!loading && !error && (
          <Box className="admin-checkinout__record-count">
            <FactCheckOutlinedIcon />
            <span>
              {filteredRecords.length}{" "}
              {filteredRecords.length === 1
                ? "record"
                : "records"}
            </span>
          </Box>
        )}
        </Box>
      </Box>

      {loading ? (
        <Box 
            className="admin-checkinout__empty"
            aria-hidden="true"
        />
      ) : error ? (
        <Box className="admin-checkinout__empty">
          <Typography>
            Attendance information is unavailable.
          </Typography>
        </Box>
      ) : filteredRecords.length === 0 ? (
        <Box className="admin-checkinout__empty">
          <EventBusyOutlinedIcon />

          <Typography>
            {records.length > 0
              ? "No attendance records match this filter."
              : emptyMessage}
          </Typography>
        </Box>
      ) : (
        <>
          <TableContainer className="admin-checkinout__table-wrapper">
            <Table
              size="small"
              stickyHeader={showDay}
              className="admin-checkinout__table"
            >
              <TableHead>
                <TableRow>
                  {showDay && (
                    <TableCell>Date</TableCell>
                  )}
                  <TableCell>Employee ID</TableCell>
                  <TableCell>Employee Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Check In</TableCell>
                  <TableCell>Check Out</TableCell>
                  <TableCell>Actual Hours</TableCell>
                  <TableCell>Requested Permission</TableCell>
                  <TableCell>Permission Requests</TableCell>
                  <TableCell>Permission Status</TableCell>
                  <TableCell>Approved Permission</TableCell>
                  <TableCell>Eligible Permission</TableCell>
                  <TableCell>Credited Hours</TableCell>
                  <TableCell>Monthly Allowance</TableCell>
                  <TableCell>Monthly Used</TableCell>
                  <TableCell>Monthly Remaining</TableCell>
                  <TableCell>Final Status</TableCell>
                  {showDay && onCorrect && (
                    <TableCell
                      align="center"
                      className="admin-checkinout__action-cell admin-checkinout__action-cell--header"
                    >
                      Action
                    </TableCell>
                  )}
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredRecords.map((record, index) => (
                  <TableRow
                    key={
                      record._id ||
                      `${record.user_id}-${record.day}-${index}`
                    }
                    hover
                  >
                    {showDay && (
                      <TableCell>
                        {formatDay(record.day)}
                      </TableCell>
                    )}

                    <TableCell className="admin-checkinout__employee-cell">
                      {record.employeeId || "-"}
                    </TableCell>

                    <TableCell>{record.employeeName || "-"}</TableCell>

                    <TableCell className="admin-checkinout__email-cell">
                      {record.email || "-"}
                    </TableCell>

                    <TableCell>
                      {formatDateTime(
                        record.checkInTime
                      )}
                    </TableCell>

                    <TableCell>
                      {formatDateTime(
                        record.checkOutTime
                      )}
                    </TableCell>

                    <TableCell>
                      {formatDuration(record.actualWorkingSeconds ?? record.totalWorkingSeconds)}
                    </TableCell>

                    <TableCell>
                      {formatPermissionHours(record.requestedPermissionHours)}
                    </TableCell>

                    <TableCell>
                      {formatPermissionRequests(record.permissionRequests)}
                    </TableCell>

                    <TableCell>{record.permissionStatus || "-"}</TableCell>

                    <TableCell>
                      {formatPermissionHours(record.approvedPermissionRequestedHours)}
                    </TableCell>

                    <TableCell>
                      {formatPermissionHours(record.approvedPermissionHours)}
                    </TableCell>

                    <TableCell>
                      {formatDuration(record.totalCreditedWorkingSeconds ?? null)}
                    </TableCell>

                    <TableCell>
                      {formatPermissionHours(record.monthlyPermissionAllowanceHours)}
                    </TableCell>

                    <TableCell>
                      {formatPermissionHours(record.monthlyPermissionUsedHours)}
                    </TableCell>

                    <TableCell>
                      {formatPermissionHours(record.monthlyPermissionRemainingHours)}
                    </TableCell>

                    <TableCell>
                      {record.attendanceStatus || "Pending"}
                    </TableCell>
                    {showDay && onCorrect && (
                      <TableCell
                        align="right"
                        className="admin-checkinout__action-cell"
                      >
                        {shouldShowCorrectionAction(record) && (
                          <Button
                            size="small"
                            className="admin-checkinout__edit-button"
                            onClick={() => onCorrect(record)}
                          >
                            Edit
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Box className="admin-checkinout__mobile-list">
            {filteredRecords.map((record, index) => (
              <AttendanceMobileCard
                key={
                  record._id ||
                  `${record.user_id}-${record.day}-${index}`
                }
                record={record}
                showDay={showDay}
                onCorrect={onCorrect}
              />
            ))}
          </Box>
        </>
      )}
    </Paper>
  );
});

/* =========================================
   MOBILE ATTENDANCE CARD
========================================= */

function AttendanceMobileCard({
  record,
  showDay,
  onCorrect,
}: {
  record: AttendanceRecord;
  showDay: boolean;
  onCorrect?: (record: AttendanceRecord) => void;
}) {
  const fields: AttendanceCardField[] = [
    ...(showDay
      ? [
          {
            label: "Date",
            value: formatDay(record.day),
          },
        ]
      : []),
    {
      label: "Check In",
      value: formatDateTime(
        record.checkInTime
      ),
    },
    {
      label: "Check Out",
      value: formatDateTime(
        record.checkOutTime
      ),
    },
    {
      label: "Working Hours",
      value: formatDuration(
        record.actualWorkingSeconds ?? record.totalWorkingSeconds
      ),
    },
    {
      label: "Requested Permission",
      value: formatPermissionHours(record.requestedPermissionHours),
    },
    {
      label: "Permission Requests",
      value: formatPermissionRequests(record.permissionRequests),
    },
    {
      label: "Permission Status",
      value: record.permissionStatus || "-",
    },
    {
      label: "Approved Permission",
      value: formatPermissionHours(record.approvedPermissionRequestedHours),
    },
    {
      label: "Eligible Permission",
      value: formatPermissionHours(record.approvedPermissionHours),
    },
    {
      label: "Credited Working Hours",
      value: formatDuration(record.totalCreditedWorkingSeconds ?? null),
    },
    {
      label: "Monthly Allowance",
      value: formatPermissionHours(record.monthlyPermissionAllowanceHours),
    },
    {
      label: "Monthly Used",
      value: formatPermissionHours(record.monthlyPermissionUsedHours),
    },
    {
      label: "Monthly Remaining",
      value: formatPermissionHours(record.monthlyPermissionRemainingHours),
    },
    {
      label: "Final Attendance Status",
      value: record.attendanceStatus || "Pending",
    },
  ];

  return (
    <Paper
      elevation={0}
      className="admin-checkinout__mobile-card"
    >
      <Box className="admin-checkinout__mobile-card-header">
        <Box className="admin-checkinout__mobile-employee">
          <Typography className="admin-checkinout__mobile-employee-id">
            {record.employeeName || "Employee"} 
          </Typography>

          <Typography className="admin-checkinout__mobile-email">
            {record.email || "-"}
          </Typography>
        </Box>

        <StatusPill record={record} />
      </Box>

      <Box className="admin-checkinout__mobile-grid">
        {fields.map((field) => (
          <Box
            key={field.label}
            className="admin-checkinout__mobile-field"
          >
            <Typography className="admin-checkinout__mobile-label">
              {field.label}
            </Typography>

            <Typography className="admin-checkinout__mobile-value">
              {field.value}
            </Typography>
          </Box>
        ))}
      </Box>
      {showDay &&
        onCorrect &&
        shouldShowCorrectionAction(record) && (
        <Button
          size="small"
          className="admin-checkinout__edit-button"
          onClick={() => onCorrect(record)}
        >
          Edit
        </Button>
      )}
    </Paper>
  );
}

export default AdminCheckinout;
