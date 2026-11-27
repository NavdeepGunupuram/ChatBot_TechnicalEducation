import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Admissions from "./pages/Admissions";
import Courses from "./pages/Courses";
import Chat from "./pages/Chat";
import Assessments from "./pages/Assessments";
import Recommendations from "./pages/Recommendations";
import Progress from "./pages/Progress";
import Profile from "./pages/Profile";
import { ThemeProvider } from "./context/ThemeContext";
import { CourseProvider } from "./context/CourseContext";

function App() {
  return (
    <ThemeProvider>
      <CourseProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<Login />} />

            {/* Main Application */}
            <Route element={<DashboardLayout />}>
              <Route path="/" element={<Dashboard />} />

              <Route path="/admissions" element={<Admissions />} />

              <Route path="/courses" element={<Courses />} />

              <Route path="/chat" element={<Chat />} />

              <Route path="/assessments" element={<Assessments />} />

              <Route path="/recommendations" element={<Recommendations />} />

              <Route path="/progress" element={<Progress />} />

              <Route path="/profile" element={<Profile />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CourseProvider>
    </ThemeProvider>
  );
}

export default App;
