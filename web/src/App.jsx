import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import TodayPage from './pages/TodayPage';
import ReportsPage from './pages/ReportsPage';
import ReportPage from './pages/ReportPage';
import ReportFormPage from './pages/ReportFormPage';
import DistrictPage from './pages/DistrictPage';
import PeaksPage from './pages/PeaksPage';
import PeakPage from './pages/PeakPage';
import MyReportsPage from './pages/MyReportsPage';
import ProfilePage from './pages/ProfilePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import NotFoundPage from './pages/NotFoundPage';

const protect = (page) => <ProtectedRoute>{page}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* доступно всем */}
        <Route path="/" element={<TodayPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/reports/:id" element={<ReportPage />} />
        <Route path="/districts/:slug" element={<DistrictPage />} />
        <Route path="/peaks" element={<PeaksPage />} />
        <Route path="/peaks/:id" element={<PeakPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* только после входа */}
        <Route path="/reports/new" element={protect(<ReportFormPage />)} />
        <Route path="/reports/:id/edit" element={protect(<ReportFormPage />)} />
        <Route path="/me" element={protect(<ProfilePage />)} />
        <Route path="/me/reports" element={protect(<MyReportsPage />)} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
