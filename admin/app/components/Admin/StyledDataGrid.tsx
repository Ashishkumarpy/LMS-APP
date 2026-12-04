"use client";
import React, { FC, useMemo } from "react";
import { Box, ThemeProvider, createTheme } from "@mui/material";
import { DataGrid, DataGridProps } from "@mui/x-data-grid";
import { useTheme } from "next-themes";

type StyledDataGridProps = DataGridProps & {
  height?: string;
};

const StyledDataGrid: FC<StyledDataGridProps> = ({
  height = "75vh",
  ...gridProps
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const muiTheme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: isDark ? "dark" : "light",
          background: {
            default: isDark ? "#111C43" : "#ffffff",
            paper: isDark ? "#111C43" : "#ffffff",
          },
        },
      }),
    [isDark]
  );

  return (
    <ThemeProvider theme={muiTheme}>
      <Box
        sx={{
          height,
          width: "100%",
          borderRadius: "12px",
          overflow: "hidden",
          border: isDark ? "1px solid #1e293b" : "1px solid #e2e8f0",
          backgroundColor: isDark ? "#111C43" : "#ffffff",
          "& .MuiDataGrid-root": {
            border: "none",
            outline: "none",
            color: isDark ? "#f1f5f9" : "#0f172a",
          },
          "& .MuiDataGrid-container--top [role='row'], & .MuiDataGrid-columnHeaders": {
            backgroundColor: isDark ? "#1b2559 !important" : "#f1f5f9 !important",
            color: isDark ? "#e2e8f0" : "#1e293b",
            borderBottom: isDark ? "1px solid #334155" : "1px solid #e2e8f0",
          },
          "& .MuiDataGrid-columnHeaderTitle": {
            fontWeight: 600,
            fontSize: "0.8rem",
          },
          "& .MuiDataGrid-sortIcon, & .MuiDataGrid-menuIconButton": {
            color: isDark ? "#cbd5e1" : "#475569",
          },
          "& .MuiDataGrid-row": {
            color: isDark ? "#e2e8f0" : "#1e293b",
            borderBottom: isDark
              ? "1px solid rgba(148, 163, 184, 0.14)"
              : "1px solid #f1f5f9",
          },
          "& .MuiDataGrid-row:hover": {
            backgroundColor: isDark
              ? "rgba(99, 102, 241, 0.08)"
              : "rgba(99, 102, 241, 0.04)",
          },
          "& .MuiDataGrid-cell": {
            borderBottom: "none !important",
          },
          "& .MuiDataGrid-virtualScroller": {
            backgroundColor: isDark ? "#111C43" : "#ffffff",
          },
          "& .MuiDataGrid-footerContainer": {
            color: isDark ? "#e2e8f0" : "#1e293b",
            borderTop: isDark ? "1px solid #1e293b" : "1px solid #e2e8f0",
            backgroundColor: isDark ? "#1b2559" : "#f8fafc",
          },
          "& .MuiTablePagination-root, & .MuiTablePagination-selectIcon": {
            color: isDark ? "#e2e8f0" : "#334155",
          },
          "& .MuiCheckbox-root": {
            color: isDark ? "#818cf8 !important" : "#4f46e5 !important",
          },
          "& .MuiDataGrid-toolbarContainer": {
            padding: "8px 12px",
            borderBottom: isDark ? "1px solid #1e293b" : "1px solid #e2e8f0",
            backgroundColor: isDark ? "#111C43" : "#ffffff",
          },
          "& .MuiDataGrid-toolbarContainer .MuiButton-text": {
            color: isDark ? "#cbd5e1 !important" : "#334155 !important",
          },
        }}
      >
        <DataGrid {...gridProps} />
      </Box>
    </ThemeProvider>
  );
};

export default StyledDataGrid;
