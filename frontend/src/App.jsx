import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import PatientDashboard from "./pages/PatientDashboard";
import DoctorDashboard from "./pages/DoctorDashboard";
import BookAppointment from "./pages/BookAppointment";
import RoleProtectedRoute from "./components/RoleProtectedRoute";
import WritePrescription from "./pages/WritePrescription";
import AdminDashboard from "./pages/AdminDashboard";
import VideoConsultation from "./pages/VideoConsultation";
import ToastProvider from "./components/ToastProvider";

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>

        {/* Public Routes */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Patient Only */}
        <Route
          path="/patient-dashboard"
          element={
            <RoleProtectedRoute allowedRole="patient">
              <PatientDashboard />
            </RoleProtectedRoute>
          }
        />

        <Route
          path="/book-appointment"
          element={
            <RoleProtectedRoute allowedRole="patient">
              <BookAppointment />
            </RoleProtectedRoute>
          }
        />

        {/* Doctor Only */}
        <Route
          path="/doctor-dashboard"
          element={
            <RoleProtectedRoute allowedRole="doctor">
              <DoctorDashboard />
            </RoleProtectedRoute>
          }
        />

        <Route
          path="/write-prescription/:id"
          element={
            <RoleProtectedRoute allowedRole="doctor">
              <WritePrescription />
            </RoleProtectedRoute>
          }
        />

        {/* Admin Only */}
        <Route
          path="/admin-dashboard"
          element={
            <RoleProtectedRoute allowedRole="admin">
              <AdminDashboard />
            </RoleProtectedRoute>
          }
        />

        {/* Video Consultation (Patient & Doctor) */}
        <Route
          path="/consultation/:id"
          element={
            <RoleProtectedRoute allowedRoles={["patient", "doctor"]}>
              <VideoConsultation />
            </RoleProtectedRoute>
          }
        />

        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
