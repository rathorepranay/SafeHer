import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MapContainer from "./components/MapContainer";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { AuthProvider } from "./context/AuthContext";
import { SOSProvider } from "./context/SOSContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { ErrorBoundary } from "./components/ErrorBoundary";
import "./theme.css";

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <SOSProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/map"
                element={
                  <ProtectedRoute>
                    <MapContainer />
                  </ProtectedRoute>
                }
              />
              <Route path="/" element={<Navigate to="/map" replace />} />
            </Routes>
          </SOSProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
