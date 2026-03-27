import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MapView from "./MapView";
import Login from "./Login";
import Register from "./Register";
import SetupContact from "./SetupContact";
import "./App.css";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<MapView />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/setup-contact" element={<SetupContact />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;