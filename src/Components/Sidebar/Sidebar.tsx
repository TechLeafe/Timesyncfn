
import { useLocation, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";

import {
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  IconButton,
  Typography,
  Tooltip,
} from "@mui/material";

import SpaceDashboardRoundedIcon from "@mui/icons-material/SpaceDashboardRounded";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import EventNoteOutlinedIcon from "@mui/icons-material/EventNoteOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import PersonAddAltOutlinedIcon from "@mui/icons-material/PersonAddAltOutlined";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import TaskAltOutlinedIcon from "@mui/icons-material/TaskAltOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";
import CakeOutlinedIcon from "@mui/icons-material/CakeOutlined";

import { HR, ADMIN, EMPLOYEE } from "../../data/permissions";

import "./Sidebar.css";

/* ==========================================
   TYPES
========================================== */

interface SidebarProps {
  mobileOpen: boolean;
  isMobile: boolean;
  isCollapsed: boolean;
  onClose: () => void;
  onOpenSupport: () => void;
  onToggleCollapse: () => void;
}

interface NavItem {
  label: string;
  icon: ReactNode;
  path: string;
  roles: number[];
}

/* ==========================================
   SIDEBAR NAVIGATION
========================================== */

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    icon: <SpaceDashboardRoundedIcon />,
    path: "/hrdashboard",
    roles: [HR],
  },
  {
    label: "Dashboard",
    icon: <SpaceDashboardRoundedIcon />,
    path: "/admindashboard",
    roles: [ADMIN],
  },
  {
    label: "Dashboard",
    icon: <SpaceDashboardRoundedIcon />,
    path: "/employeedashboard",
    roles: [EMPLOYEE],
  },
  {
    label: "Daily Task",
    icon: <TaskAltOutlinedIcon />,
    path: "/daily-task",
    roles: [ADMIN, HR],
  },
  {
    label: "Employee Creation",
    icon: <PersonAddAltOutlinedIcon />,
    path: "/employee-creation",
    roles: [HR, ADMIN],
  },
  {
    label: "Employee Management",
    icon: <ManageAccountsOutlinedIcon />,
    path: "/employee-management",
    roles: [HR, ADMIN],
  },
  {
    label: "Company Calendar",
    icon: <CalendarMonthOutlinedIcon />,
    path: "/calendar",
    roles: [HR, ADMIN, EMPLOYEE],
  },
  {
    label: "Time Checker",
    icon: <AccessTimeOutlinedIcon />,
    path: "/checkinout",
    roles: [HR, ADMIN, EMPLOYEE],
  },
  {
    label: "Leave Policies",
    icon: <VerifiedUserOutlinedIcon />,
    path: "/leave-policies",
    roles: [HR, ADMIN, EMPLOYEE],
  },
  {
    label: "Holidays",
    icon: <EventNoteOutlinedIcon />,
    path: "/holiday",
    roles: [HR, ADMIN],
  },
  {
    label: "Leave Requests",
    icon: <EventAvailableOutlinedIcon />,
    path: "/admin-leaves-permissions",
    roles: [HR, ADMIN],
  },
  {
    label: "Leaves Apply",
    icon: <EventAvailableOutlinedIcon />,
    path: "/employee-leaves-permissions",
    roles: [EMPLOYEE],
  },
  {
    label: "Birthday Creation",
    icon: <CakeOutlinedIcon />,
    path: "/birthday-creation",
    roles: [HR, ADMIN],
  },
];

/* ==========================================
   SIDEBAR COMPONENT
========================================== */

function Sidebar({
  mobileOpen,
  isMobile,
  isCollapsed,
  onClose,
  onOpenSupport,
  onToggleCollapse,
}: SidebarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  /* ==========================================
     GET LOGGED-IN USER ROLE
  ========================================== */

  const storedUser = localStorage.getItem("loggedInUser");

  let userType: number | null = null;

  if (storedUser) {
    try {
      const user = JSON.parse(storedUser);
      const parsedType = Number(user.userType);

      userType = Number.isFinite(parsedType)
        ? parsedType
        : null;
    } catch {
      userType = null;
    }
  }

  /* ==========================================
     FILTER NAVIGATION BY ROLE
  ========================================== */

  const visibleNavItems =
    userType !== null
      ? navItems.filter((item) =>
          item.roles.includes(userType)
        )
      : [];

  /* ==========================================
     NAVIGATION HANDLER
  ========================================== */

  const handleNavigate = (path: string) => {
    navigate(path);

    if (isMobile) {
      onClose();
    }
  };

  /* ==========================================
     EMPLOYEE SUPPORT HANDLER
  ========================================== */

  const handleSupportClick = () => {
    if (isMobile) {
      onClose();
    }

    onOpenSupport();
  };

  /* ==========================================
     LOGOUT HANDLER
  ========================================== */

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.replace("/login");
  };

  /* ==========================================
     JSX
  ========================================== */

  return (
    <Drawer
      variant={isMobile ? "temporary" : "permanent"}
      open={isMobile ? mobileOpen : true}
      onClose={onClose}
      className={`sidebar-drawer ${
        isMobile
          ? "sidebar-drawer-mobile"
          : "sidebar-drawer-desktop"
      } ${
        !isMobile && isCollapsed
          ? "sidebar-drawer-collapsed"
          : ""
      }`}
      ModalProps={
        isMobile ? { keepMounted: true } : undefined
      }
    >
      <Box
        className={`sidebar-container ${
          !isMobile && isCollapsed
            ? "sidebar-container-collapsed"
            : ""
        }`}
      >
        {/* ======================================
            LOGO AND WORKSPACE TITLE
        ====================================== */}

        <Box className="sidebar-logo">
          <Box className="sidebar-brand-info">
            <Box className="sidebar-logo-image">
              <img
                src={
                    isCollapsed
                      ? "/hrms logo.png"
                      : "/hrms logo v 1.6.jpg"
                }
                alt="HRMS Portal Logo"
              />
   
            </Box>

            {!isCollapsed && (
              <Typography className="sidebar-brand-subtitle">
                Employee Workspace
              </Typography>
            )}
          </Box>

          {/* MOBILE CLOSE BUTTON */}

          {isMobile && (
            <IconButton
              onClick={onClose}
              aria-label="Close navigation"
              className="sidebar-close-button"
              size="small"
            >
              <CloseRoundedIcon />
            </IconButton>
          )}
          
        </Box>

        {/* ======================================
    WORKSPACE TITLE + COLLAPSE BUTTON
====================================== */}

<Box className="sidebar-section-header">
  {!isCollapsed && (
    <Typography
      className="sidebar-section-title"
      component="div"
    >
      WORKSPACE
    </Typography>
  )}

  {!isMobile && (
    <Tooltip
      title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      placement="right"
      arrow
    >
      <IconButton
        className="sidebar-collapse-button"
        onClick={() => {
            console.log("SIDEBAR BUTTON CLICKED");
            onToggleCollapse();
        }}
        aria-label={
          isCollapsed ? "Expand sidebar" : "Collapse sidebar"
        }
        size="small"
      >
        <img
          key={isCollapsed ? "collapsed" : "expanded"}
          src={
            isCollapsed
              ? "/sidebar-expand.svg"
              : "/sidebar-collapse.svg"
          }
          alt=""
          className="sidebar-collapse-icon"
        />
      </IconButton>
    </Tooltip>
  )}
</Box>
        {/* ======================================
            ROLE-BASED NAVIGATION
        ====================================== */}

        <List
          className="sidebar-nav"
          component="nav"
          aria-label="Main navigation"
        >
          {visibleNavItems.map((item) => {
            const isActive =
              pathname === item.path ||
              pathname.startsWith(`${item.path}/`);

            return (
              <Tooltip
                key={`${item.label}-${item.path}`}
                title={isCollapsed ? item.label : ""}
                placement="right"
                arrow
              >
                <ListItemButton
                  selected={isActive}
                  className={`sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`}
                  onClick={() =>
                    handleNavigate(item.path)
                  }
                >
                  <ListItemIcon className="sidebar-nav-icon">
                    {item.icon}
                  </ListItemIcon>

                  {!isCollapsed && (
                    <ListItemText
                      primary={item.label}
                      className="sidebar-nav-text"
                    />
                  )}

                  {isActive && (
                    <span
                      className="sidebar-active-indicator"
                      aria-hidden="true"
                    />
                  )}
                </ListItemButton>
              </Tooltip>
            );
          })}
        </List>

        {/* ======================================
            SIDEBAR FOOTER
        ====================================== */}

        <Box className="sidebar-bottom">
          {/* EMPLOYEE SUPPORT CARD */}

          <Tooltip
            title={isCollapsed ? "Employee Support" : ""}
            placement="right"
            arrow
          >
            <Box
              component="button"
              type="button"
              className="sidebar-support-card"
              onClick={handleSupportClick}
              aria-label="Open Employee Support"
              sx={{
                width: "100%",
                display: "block",
                textAlign: "left",
                cursor: "pointer",
                font: "inherit",
                color: "inherit",
                transition:
                  "background-color 0.2s ease, border-color 0.2s ease",
                "&:hover": {
                  backgroundColor: "#DDF4E7",
                  borderColor: "#B7E5C9",
                },
                "&:focus-visible": {
                  outline: "2px solid #00875A",
                  outlineOffset: "3px",
                },
              }}
            >
              <Box className="sidebar-support-icon">
                <SupportAgentOutlinedIcon />
              </Box>

              {!isCollapsed && (
                <>
                  <Typography className="sidebar-support-title">
                    Employee Support
                  </Typography>

                  <Typography className="sidebar-support-description">
                    Need assistance? Contact your HR team.
                  </Typography>
                </>
              )}
            </Box>
          </Tooltip>

          {/* DIVIDER */}

          <Divider className="sidebar-divider" />

          {/* LOGOUT */}

          <Tooltip
            title={isCollapsed ? "Log out" : ""}
            placement="right"
            arrow
          >
            <ListItemButton
              className="sidebar-logout"
              onClick={handleLogout}
            >
              <ListItemIcon className="sidebar-logout-icon">
                <LogoutOutlinedIcon />
              </ListItemIcon>

              {!isCollapsed && (
                <ListItemText
                  primary="Log out"
                  className="sidebar-logout-text"
                />
              )}
            </ListItemButton>
          </Tooltip>
        </Box>
      </Box>
    </Drawer>
  );
}

export default Sidebar;
