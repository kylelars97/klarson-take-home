/// <reference lib="dom" />
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { useProfileQuery } from "./hooks/use-profile-query.ts";
import { ProfileProvider } from "./libs/ProfileContext.tsx";
import { AppShell } from "./components/AppShell.tsx";
import { NotFoundPage } from "./components/NotFoundPage.tsx";
import { ErrorState, LoadingState } from "./components/ui/States.tsx";
import { DashboardPage } from "./routes/dashboard/DashboardPage.tsx";
import { IssuesPage } from "./routes/issues/IssuesPage.tsx";
import { IssueReportPage } from "./routes/issues/IssueReportPage.tsx";
import { IssueDetailPage } from "./routes/issues/IssueDetailPage.tsx";
import { AircraftPage } from "./routes/aircraft/AircraftPage.tsx";
import { AircraftDetailPage } from "./routes/aircraft/AircraftDetailPage.tsx";
import { CalendarPage } from "./routes/calendar/CalendarPage.tsx";
import { PeoplePage } from "./routes/people/PeoplePage.tsx";
import { ProfilePage } from "./routes/profile/ProfilePage.tsx";
import "./styles.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10_000,
      refetchOnWindowFocus: false,
    },
  },
});

function Root() {
  const profileQuery = useProfileQuery();

  if (profileQuery.isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <LoadingState label="Loading operator profile…" />
      </div>
    );
  }

  if (profileQuery.isError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <ErrorState
          error={profileQuery.error}
          title="Unable to load the operator profile"
          onRetry={() => void profileQuery.refetch()}
        />
      </div>
    );
  }

  return (
    <ProfileProvider profile={profileQuery.data}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="issues" element={<IssuesPage />} />
            <Route path="issues/new" element={<IssueReportPage />} />
            <Route path="issues/:issueId" element={<IssueDetailPage />} />
            <Route path="aircraft" element={<AircraftPage />} />
            <Route path="aircraft/:aircraftId" element={<AircraftDetailPage />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="people" element={<PeoplePage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ProfileProvider>
  );
}

const container = document.getElementById("root");
if (!container) throw new Error("Root element was not found.");

createRoot(container).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Root />
    </QueryClientProvider>
  </StrictMode>,
);
