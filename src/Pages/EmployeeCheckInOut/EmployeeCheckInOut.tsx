import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  //CircularProgress,
  Divider,
  Snackbar,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@mui/material";
import { useNavigate } from "react-router-dom";

import NearMeOutlinedIcon from "@mui/icons-material/NearMeOutlined";

import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import LoginRoundedIcon from "@mui/icons-material/LoginRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import BusinessCenterOutlinedIcon from "@mui/icons-material/BusinessCenterOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
// import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";

import api from "../../api/axiosInstance";
import { isMobileDevice } from "../../utils/deviceDetection";
import "./EmployeeCheckInOut.css";

interface Employee {
  [x: string]: string;
  name: string;
  designation: string;
  employeeId: string;
  department: string;
  email: string;
  team: string;
  reportingManager: string;
  location: string;
}

interface StoredUser {
  userId?: string;
  employeeId?: string;
  name?: string;
  designation?: string;
  department?: string;
  email?: string;
  team?: string;
  reportingManager?: string;
  location?: string;
  userType?: number | string;
}

interface OnDutySession {
  reason: string;
  stepOutTime: string | null;
  stepInTime?: string | null;
  durationSeconds?: number | null;
  status: "In Progress" | "Completed";
}
interface AttendanceRecord {
  employeeId?: string;
  user_id?: string;
  email?: string;
  day?: string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  isOnDuty?: boolean;
  activeODSession?: OnDutySession | null;
  onDutySessions?: OnDutySession[];
  currentWorkingSeconds?: number;
  totalWorkingSeconds?: number | null;
  attendanceStatus?: string;
  activeCheckInTime?: string | null;
  sessions?: {
    checkInTime?: string | null;
    checkOutTime?: string | null;
  }[];
}

interface AttendanceResponse {
  data?: {
    checkInTime?: string | null;
    checkOutTime?: string | null;
    totalWorkingSeconds?: number | null;
    attendanceStatus?: string;
    activeCheckInTime?: string | null;
  };
  checkInTime?: string | null;
  checkOutTime?: string | null;
  totalWorkingSeconds?: number | null;
  attendanceStatus?: string;
  activeCheckInTime?: string | null;
}

type AttendanceStatus =
  | "unknown"
  | "not-checked-in"
  | "checked-in"
  | "on-duty"
  | "checked-out";

type ToastMessage = {
  severity: "success" | "error";
  text: string;
};

const getStoredUser = (): StoredUser | null => {
  try {
    const stored = localStorage.getItem("loggedInUser");

    if (!stored) return null;

    const parsed: unknown = JSON.parse(stored);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }

    return parsed as StoredUser;
  } catch {
    return null;
  }
};

const initialUser = getStoredUser();

const makeEmployee = (user: StoredUser | null): Employee => ({
  name: user?.name || "Employee",
  designation: user?.designation || "Employee",
  employeeId: user?.employeeId || user?.userId || "-",
  team: user?.team || "-",
  department: user?.department || "-",
  email: user?.email || "-",
  reportingManager: user?.reportingManager || "-",
  location: user?.location || "Office - Tech Leafe Technologies ",
});

const formatTimer = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds));

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  return [hours, minutes, secs]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
};

const formatClockTime = (value: string | Date | null): string => {
  if (!value) return "--";

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "--";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const getApiError = (error: unknown, fallback: string): string => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as {
        response?: {
          data?: { message?: string };
        };
      }
    ).response;

    if (response?.data?.message) {
      return response.data.message;
    }
  }

  return fallback;
};

const getDashboardRoute = (userType?: number | string) => {
  switch (Number(userType)) {
    case 1:
      return "/admindashboard";

    case 2:
      return "/hrdashboard";

    case 3:
      return "/employeedashboard";

    default:
      return "/login";
  }
};

const ON_DUTY_REASONS = [
  "Client Meeting",
  "Bank-Related Work",
  "Official Document Submission",
  "Government Office Visit",
  "Site Visit / Field Work",
  "Vendor / Supplier Meeting",
  "Inter-Office Visit",
  "Company-Related Errand",
  "Official Training / Event",
];

const EmployeeCheckInOut = () => {
  const navigate = useNavigate();
  const [mobileRestricted] = useState(() => isMobileDevice());
  const [employee, setEmployee] = useState<Employee>(() =>
    makeEmployee(initialUser),
  );

  const [status, setStatus] = useState<AttendanceStatus>("unknown");

  const [checkInTime, setCheckInTime] = useState<Date | null>(null);

  const [activeCheckInTime, setActiveCheckInTime] = useState<Date | null>(null);

  const [checkOutTime, setCheckOutTime] = useState<Date | null>(null);

  const [onDutyModalOpen, setOnDutyModalOpen] = useState(false);
  const [selectedODReason, setSelectedODReason] = useState("");
  const [activeODSession, setActiveODSession] = useState<OnDutySession | null>(
    null,
  );
  const [odElapsedSeconds, setOdElapsedSeconds] = useState(0);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [accumulatedSeconds, setAccumulatedSeconds] = useState(0);

  const [attendanceStatus, setAttendanceStatus] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const isOnDuty = status === "on-duty";
  const isCheckedIn = status === "checked-in" || isOnDuty;
  const isCheckedOut = status === "checked-out";

  const todayLabel = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  /* ================= FETCH STATUS ================= */

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/attendance/my-status");

      const record: AttendanceRecord | null = response.data?.data ?? null;

      // No attendance record means the employee has not checked in today.
      if (!record) {
        setCheckInTime(null);
        setActiveCheckInTime(null);
        setCheckOutTime(null);
        setAccumulatedSeconds(0);
        setElapsedSeconds(0);
        setAttendanceStatus(null);
        setActiveODSession(null);
        setOdElapsedSeconds(0);
        setStatus("not-checked-in");

        return true;
      }

      const inTime = record.checkInTime ? new Date(record.checkInTime) : null;

      const outTime = record.checkOutTime
        ? new Date(record.checkOutTime)
        : null;

      const validIn = inTime && !Number.isNaN(inTime.getTime()) ? inTime : null;

      const validOut =
        outTime && !Number.isNaN(outTime.getTime()) ? outTime : null;

      const activeOD =
        record.activeODSession ||
        record.onDutySessions?.find(
          (session) => session.status === "In Progress",
        ) ||
        null;

      const isCurrentlyOnDuty = record.isOnDuty || Boolean(activeOD);

      // Find the active check-in session.
      // During On-Duty, the working timer must remain paused.
      const activeSession = record.sessions?.find(
        (session) => !session.checkOutTime,
      );

      const activeInValue = isCurrentlyOnDuty
        ? null
        : record.activeCheckInTime ||
          activeSession?.checkInTime ||
          (!validOut ? record.checkInTime : null);

      const activeInTime = activeInValue ? new Date(activeInValue) : null;

      const validActiveInTime =
        activeInTime && !Number.isNaN(activeInTime.getTime())
          ? activeInTime
          : null;

      const workingSeconds = Math.max(
        0,
        record.currentWorkingSeconds ?? record.totalWorkingSeconds ?? 0,
      );

      setCheckInTime(validIn);
      setActiveCheckInTime(validActiveInTime);
      setCheckOutTime(validOut);
      setAccumulatedSeconds(workingSeconds);
      setElapsedSeconds(workingSeconds);
      setActiveODSession(activeOD);

      setAttendanceStatus(
        validIn && !validOut
          ? "In Progress"
          : (record.attendanceStatus ?? null),
      );

      if (validOut) {
        setStatus("checked-out");
      } else if (isCurrentlyOnDuty) {
        setStatus("on-duty");
      } else if (validActiveInTime || validIn) {
        setStatus("checked-in");
      } else {
        setStatus("not-checked-in");
      }

      if (!isCurrentlyOnDuty) {
        setOdElapsedSeconds(0);
      }

      return true;
    } catch (err) {
      setError(
        getApiError(
          err,
          err instanceof Error
            ? err.message
            : "Unable to load attendance status.",
        ),
      );

      setStatus("unknown");
      setCheckInTime(null);
      setActiveCheckInTime(null);
      setCheckOutTime(null);
      setAccumulatedSeconds(0);
      setElapsedSeconds(0);

      return false;
    } finally {
      setLoading(false);
    }
  }, []);
  /* ================= INITIAL LOAD ================= */

  useEffect(() => {
    void fetchStatus();

    const user = getStoredUser();

    if (Number(user?.userType) !== 3) {
      return;
    }

    /*
     * The employee dashboard endpoint is used
     * only for optional employee-role profile details.
     * HR/Admin may not have access to it.
     */

    const loadProfile = async () => {
      try {
        const response = await api.post("/dashboard/employee", { date: "" });

        const payload = response.data?.data ?? response.data;

        // The API response contains payload.employee
        const info = payload?.employee;

        if (info) {
          setEmployee((current) => ({
            ...current,
            name: info.name ?? current.name,
            designation: info.designation ?? current.designation,
            employeeId: info.employeeId ?? current.employeeId,
            email: info.email ?? current.email,
            team: info.team ?? current.team,
          }));
        }
      } catch (error) {
        console.error("Failed to load employee profile:", error);
        // Keep profile data from the current login.
      }
    };

    void loadProfile();
  }, [fetchStatus]);

  /* ================= LIVE TIMER ================= */

  useEffect(() => {
    if (status !== "checked-in" || !activeCheckInTime) {
      return;
    }

    const updateTimer = () => {
      const seconds = Math.floor(
        accumulatedSeconds + (Date.now() - activeCheckInTime.getTime()) / 1000,
      );

      setElapsedSeconds(Math.max(0, seconds));
    };

    updateTimer();

    const interval = window.setInterval(updateTimer, 1000);

    return () => window.clearInterval(interval);
  }, [isCheckedIn, activeCheckInTime, accumulatedSeconds]);

  /* ================= ON-DUTY TIMER ================= */

  useEffect(() => {
    if (!isOnDuty || !activeODSession?.stepOutTime) {
      return;
    }

    const stepOutTime = new Date(activeODSession.stepOutTime);

    if (Number.isNaN(stepOutTime.getTime())) return;

    const updateODTimer = () => {
      const seconds = Math.floor((Date.now() - stepOutTime.getTime()) / 1000);

      setOdElapsedSeconds(Math.max(0, seconds));
    };

    updateODTimer();

    const interval = window.setInterval(updateODTimer, 1000);

    return () => window.clearInterval(interval);
  }, [isOnDuty, activeODSession]);

  /* ================= CHECK IN ================= */

  const handleCheckIn = async () => {
    if (mobileRestricted || isMobileDevice()) return;
    if (
      submitting ||
      loading ||
      (status !== "not-checked-in" && status !== "checked-out")
    ) {
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await api.post<AttendanceResponse>(
        "/attendance/check-in",
      );

      const payload = response.data?.data ?? response.data;
      const previousSeconds = Math.max(0, payload?.totalWorkingSeconds ?? 0);

      const returnedTime = payload?.checkInTime
        ? new Date(payload.checkInTime)
        : new Date();
      const returnedActiveTime = payload?.activeCheckInTime
        ? new Date(payload.activeCheckInTime)
        : returnedTime;

      const activeTime = Number.isNaN(returnedActiveTime.getTime())
        ? new Date()
        : returnedActiveTime;
      const firstCheckInTime =
        checkInTime && !Number.isNaN(checkInTime.getTime())
          ? checkInTime
          : Number.isNaN(returnedTime.getTime())
            ? activeTime
            : returnedTime;

      setCheckInTime(firstCheckInTime);
      setActiveCheckInTime(activeTime);
      setCheckOutTime(null);
      setAccumulatedSeconds(previousSeconds);
      setElapsedSeconds(previousSeconds);
      setStatus("checked-in");
      setAttendanceStatus(payload?.attendanceStatus ?? "In Progress");

      setToast({
        severity: "success",
        text: "Checked in successfully.",
      });
      const dashboardRoute = getDashboardRoute(getStoredUser()?.userType);

      navigate(dashboardRoute, { replace: true });
    } catch (err) {
      setToast({
        severity: "error",
        text: getApiError(
          err,
          "Unable to check in. Please refresh your attendance status.",
        ),
      });

      // Reconcile with the backend after a failed request.
      await fetchStatus();
    } finally {
      setSubmitting(false);
    }
  };

  /* ================= CHECK OUT ================= */

  const handleCheckOut = async () => {
    if (mobileRestricted || isMobileDevice()) return;
    if (submitting || loading || status !== "checked-in") {
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await api.post<AttendanceResponse>(
        "/attendance/check-out",
      );
      const payload = response.data?.data ?? response.data;
      const elapsedWorkingSeconds =
        accumulatedSeconds +
        (activeCheckInTime
          ? Math.floor((Date.now() - activeCheckInTime.getTime()) / 1000)
          : 0);
      const totalSeconds = Math.max(
        0,
        payload?.totalWorkingSeconds ?? 0,
        elapsedWorkingSeconds,
      );
      const returnedCheckOutTime = payload?.checkOutTime
        ? new Date(payload.checkOutTime)
        : new Date();
      const validCheckOutTime = Number.isNaN(returnedCheckOutTime.getTime())
        ? new Date()
        : returnedCheckOutTime;
      let fallbackAttendanceStatus: string | null = null;

      if (totalSeconds >= 9 * 60 * 60) {
        fallbackAttendanceStatus = "Present";
      } else if (totalSeconds >= 5 * 60 * 60) {
        fallbackAttendanceStatus = "Half-Day Present";
      }

      const resolvedAttendanceStatus =
        payload?.attendanceStatus ?? fallbackAttendanceStatus;

      setCheckOutTime(validCheckOutTime);
      setActiveCheckInTime(null);
      setAccumulatedSeconds(totalSeconds);
      setElapsedSeconds(totalSeconds);
      setStatus("checked-out");
      setAttendanceStatus(resolvedAttendanceStatus);

      setToast({
        severity: "success",
        text: "Checked out successfully.",
      });
    } catch (err) {
      setToast({
        severity: "error",
        text: getApiError(err, "Unable to check out. Please try again."),
      });

      await fetchStatus();
    } finally {
      setSubmitting(false);
    }
  };

  /* ================= STEP OUT ================= */

  const handleStepOut = async () => {
    if (
      !selectedODReason ||
      submitting ||
      loading ||
      !isCheckedIn ||
      isOnDuty
    ) {
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/attendance/step-out", {
        reason: selectedODReason,
      });

      setOnDutyModalOpen(false);
      setSelectedODReason("");

      await fetchStatus();

      setToast({
        severity: "success",
        text: "Step-Out recorded successfully.",
      });
    } catch (err) {
      setToast({
        severity: "error",
        text: getApiError(err, "Unable to Step-Out. Please try again."),
      });

      await fetchStatus();
    } finally {
      setSubmitting(false);
    }
  };

  /* ================= STEP IN ================= */

  const handleStepIn = async () => {
    if (submitting || loading || !isOnDuty) return;

    setSubmitting(true);

    try {
      await api.post("/attendance/step-in");

      await fetchStatus();

      setToast({
        severity: "success",
        text: "Step-In recorded successfully. Your working timer has resumed.",
      });
    } catch (err) {
      setToast({
        severity: "error",
        text: getApiError(err, "Unable to Step-In. Please try again."),
      });

      await fetchStatus();
    } finally {
      setSubmitting(false);
    }
  };

  /* ================= STATUS DETAILS ================= */

  const statusLabel =
    status === "checked-in"
      ? "Checked In"
      : status === "on-duty"
        ? "On-Duty"
        : status === "checked-out"
          ? "Checked Out"
          : status === "not-checked-in"
            ? "Not Checked In"
            : "Status Unavailable";

  const statusClass =
    status === "checked-in"
      ? "attendance-status-active"
      : status === "on-duty"
        ? "attendance-status-on-duty"
        : status === "checked-out"
          ? "attendance-status-complete"
          : "attendance-status-pending";

  const userInitials = employee.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const actionDisabled =
    loading || submitting || status === "unknown" || mobileRestricted;

  const timerValue = isCheckedIn || isCheckedOut ? elapsedSeconds : 0;
  const timerAttendanceStatus = isCheckedIn
    ? "In Progress"
    : attendanceStatus && attendanceStatus !== "Pending"
      ? attendanceStatus
      : null;

  /* ================= UI ================= */

  return (
    <Box className="employee-attendance-page">
      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={4000}
        onClose={() => setToast(null)}
        anchorOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        {toast ? (
          <Alert
            severity={toast.severity}
            variant="filled"
            onClose={() => setToast(null)}
          >
            {toast.text}
          </Alert>
        ) : undefined}
      </Snackbar>

      {/* DATE AND STATUS */}

      {/* <Box className="attendance-overview">
        <Box className="attendance-overview-date">
          <CalendarTodayOutlinedIcon />
          <Typography>{todayLabel}</Typography>
        </Box>

        <Box
          className={`attendance-status-badge ${statusClass}`}
        >
          <span className="attendance-status-dot" />
          {loading ? "Loading status..." : statusLabel}
        </Box>
      </Box> */}

      {/* ERROR AND RETRY */}

      {error && (
        <Alert
          severity="error"
          className="attendance-error"
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<RefreshRoundedIcon />}
              onClick={() => void fetchStatus()}
              disabled={loading || submitting}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Box className="employee-attendance-container">
        {/* EMPLOYEE CARD */}

        <Card className="employee-profile-card">
          <CardContent className="employee-profile-content">
            <Box className="employee-profile-top-label">MY ATTENDANCE</Box>
            <Avatar className="employee-profile-avatar">
              {userInitials || "E"}
            </Avatar>
            <Typography className="employee-name">{employee.name}</Typography>
            <Typography className="employee-designation">
              {employee.designation}
            </Typography>
            <Box className="employee-profile-status">
              <span className={`attendance-status-dot ${statusClass}`} />
              {statusLabel}
            </Box>
            <Divider className="employee-profile-divider" />
            <Box className="employee-session-info">
              <Box className="employee-session-row">
                <span>Date</span>
                <strong>{todayLabel}</strong>
              </Box>

              <Box className="employee-session-row">
                <span>Check In</span>
                <strong>{formatClockTime(checkInTime)}</strong>
              </Box>

              <Box className="employee-session-row">
                <span>Check Out</span>
                <strong>{formatClockTime(checkOutTime)}</strong>
              </Box>
            </Box>
            {mobileRestricted && (
              <Alert
                severity="warning"
                sx={{ mt: 2, mb: 1, textAlign: "left" }}
              >
                Check In and Check Out are available only on laptops and desktop
                computers.
              </Alert>
            )}
            <Box className="attendance-actions">
              <Button
                fullWidth
                variant="contained"
                className="check-in-button"
                disabled={actionDisabled || isOnDuty}
                onClick={isCheckedIn ? handleCheckOut : handleCheckIn}
                startIcon={
                  // submitting ? (
                  //   <CircularProgress size={17} color="inherit" />
                  // ) :
                  isCheckedIn ? <LogoutRoundedIcon /> : <LoginRoundedIcon />
                }
              >
                {submitting
                  ? "Processing..."
                  : isOnDuty
                    ? "On-Duty"
                    : isCheckedIn
                      ? "Check Out"
                      : "Check In"}
              </Button>

              {status === "checked-in" && (
                <Button
                  fullWidth
                  variant="outlined"
                  className="on-duty-button step-out-button"
                  disabled={actionDisabled}
                  onClick={() => setOnDutyModalOpen(true)}
                  startIcon={<NearMeOutlinedIcon />}
                >
                  Step-Out (On-Duty)
                </Button>
              )}

              {isOnDuty && (
                <Button
                  fullWidth
                  variant="outlined"
                  className="on-duty-button step-in-button"
                  disabled={actionDisabled}
                  onClick={handleStepIn}
                  startIcon={<LoginRoundedIcon />}
                >
                  {submitting ? "Processing..." : "Step-In"}
                </Button>
              )}
            </Box>

            <Box className="employee-location">
              <LocationOnOutlinedIcon />
              <Typography>{employee.location}</Typography>
            </Box>
          </CardContent>
        </Card>

        {/* RIGHT COLUMN */}

        <Box className="attendance-right-section">
          {/* TIMER */}

          <Card className="timer-card">
            <CardContent className="timer-card-content">
              <Box className="timer-left">
                <Box className="timer-heading">
                  <Typography>Total Working Time Today</Typography>
                </Box>

                <Typography className="timer-value">
                  {formatTimer(timerValue)}
                </Typography>

                <Box className="timer-labels">
                  <Typography>Hours</Typography>
                  <Typography>Minutes</Typography>
                  <Typography>Seconds</Typography>
                </Box>

                {timerAttendanceStatus && (
                  <Box className="timer-attendance-status" role="status">
                    <Typography>{timerAttendanceStatus}</Typography>
                  </Box>
                )}
              </Box>

              <Box className="timer-message">
                <Box className="timer-message-icon">
                  <AccessTimeOutlinedIcon />
                </Box>

                <Typography className="timer-message-title">
                  {isCheckedIn
                    ? "Session in progress"
                    : isCheckedOut
                      ? "Session completed"
                      : "Ready to start?"}
                </Typography>

                <Typography className="timer-message-subtitle">
                  {isCheckedIn
                    ? "Your session timer is running."
                    : isCheckedOut
                      ? "Check in again to start another session."
                      : "Check in to start tracking time."}
                </Typography>
              </Box>
            </CardContent>
          </Card>

          {/* ACTIVE ON-DUTY DETAILS */}

          {isOnDuty && activeODSession && (
            <Card className="on-duty-details-card">
              <CardContent className="on-duty-details-content">
                <Box className="on-duty-details-header">
                  <Box className="on-duty-details-title">
                    <Typography>Official On-Duty</Typography>
                  </Box>

                  <Box className="on-duty-active-badge">
                    <span className="on-duty-active-dot" />
                    In Progress
                  </Box>
                </Box>

                <Box className="on-duty-reason-section">
                  <LocationOnOutlinedIcon />
                  <Typography className="on-duty-reason">
                    {activeODSession.reason}
                  </Typography>
                </Box>

                <Divider />

                <Box className="on-duty-time-grid">
                  <Box>
                    <Typography className="on-duty-info-label">
                      Step-Out Time
                    </Typography>

                    <Typography className="on-duty-info-value">
                      {formatClockTime(activeODSession.stepOutTime)}
                    </Typography>
                  </Box>

                  <Box>
                    <Typography className="on-duty-info-label">
                      On-Duty Duration
                    </Typography>

                    <Typography className="on-duty-duration">
                      {formatTimer(odElapsedSeconds)}
                    </Typography>
                  </Box>
                </Box>

                <Box className="on-duty-pause-message">
                  <AccessTimeOutlinedIcon />
                  <Typography>
                    Your working timer is paused until you Step-In.
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          )}

          {/* EMPLOYEE DETAILS */}

          <Card className="employee-details-card">
            <CardContent className="employee-details-content">
              <Box className="details-title">
                <PersonOutlineOutlinedIcon />
                <Box>
                  <Typography className="details-heading">
                    Employee Details
                  </Typography>
                  <Typography className="details-subheading">
                    Your workplace information
                  </Typography>
                </Box>
              </Box>

              <Box className="details-grid">
                <Box className="details-column">
                  <DetailItem
                    icon={<PersonOutlineOutlinedIcon />}
                    label="Full Name"
                    value={employee.name}
                  />

                  <DetailItem
                    icon={<BadgeOutlinedIcon />}
                    label="Employee ID"
                    value={employee.employeeId}
                  />

                  <DetailItem
                    icon={<BusinessCenterOutlinedIcon />}
                    label="Team"
                    value={employee.team || "—"}
                  />
                </Box>

                <Divider
                  orientation="vertical"
                  flexItem
                  className="details-divider"
                />

                <Box className="details-column">
                  <DetailItem
                    icon={<BusinessCenterOutlinedIcon />}
                    label="Designation"
                    value={employee.designation}
                  />

                  <DetailItem
                    icon={<EmailOutlinedIcon />}
                    label="Email Address"
                    value={employee.email}
                  />

                  <DetailItem
                    icon={<GroupsOutlinedIcon />}
                    label="Reporting Manager"
                    value="Dhamini A"
                  />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Box>

      <Dialog
        className="on-duty-dialog"
        open={onDutyModalOpen}
        onClose={() => {
          if (!submitting) {
            setOnDutyModalOpen(false);
            setSelectedODReason("");
          }
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle className="on-duty-dialog-title">
          Step-Out – On-Duty
        </DialogTitle>

        <DialogContent className="on-duty-dialog-content">
          <Typography sx={{ mb: 2, mt: 1 }}>
            Please select the reason for your official On-Duty activity.
          </Typography>

          <FormControl component="fieldset" fullWidth>
            <RadioGroup
              className="on-duty-radio-group"
              value={selectedODReason}
              onChange={(event) => setSelectedODReason(event.target.value)}
            >
              {ON_DUTY_REASONS.map((reason) => (
                <FormControlLabel
                  key={reason}
                  value={reason}
                  control={<Radio />}
                  label={reason}
                />
              ))}
            </RadioGroup>
          </FormControl>
        </DialogContent>

        <DialogActions className="on-duty-dialog-actions" sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => {
              setOnDutyModalOpen(false);
              setSelectedODReason("");
            }}
            disabled={submitting}
            color="inherit"
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleStepOut}
            disabled={!selectedODReason || submitting || loading}
          >
            {submitting ? "Processing..." : "Confirm Step-Out"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

/* ================= DETAIL ITEM ================= */

interface DetailItemProps {
  icon: ReactNode;
  label: string;
  value: string;
}

const DetailItem = ({ icon, label, value }: DetailItemProps) => (
  <Box className="detail-item">
    <Box className="detail-icon">{icon}</Box>

    <Box className="detail-text">
      <Typography className="detail-label">{label}</Typography>

      <Typography className="detail-value">{value}</Typography>
    </Box>
  </Box>
);

export default EmployeeCheckInOut;
