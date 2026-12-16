import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegistrationPage from './pages/RegistrationPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import TeamPage from './pages/TeamPage.jsx';
import IncomePage from './pages/IncomePage.jsx';
import WithdrawPage from './pages/WithdrawPage.jsx';
import BankPage from './pages/BankPage.jsx';
import RechargePage from './pages/RechargePage.jsx';
import TaskPage from './pages/TaskPage.jsx';
import InvitePage from './pages/InvitePage.jsx';
import PurchasePage from './pages/PurchasePage.jsx';
import SharePage from './pages/SharePage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/registration" replace />} />
      <Route path="/index.html" element={<Navigate to="/registration" replace />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/home.html" element={<Navigate to="/home" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registration" element={<RegistrationPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/team" element={<TeamPage />} />
      <Route path="/income" element={<IncomePage />} />
      <Route path="/withdraw" element={<WithdrawPage />} />
      <Route path="/bank" element={<BankPage />} />
      <Route path="/recharge" element={<RechargePage />} />
      <Route path="/task" element={<TaskPage />} />
      <Route path="/invite" element={<InvitePage />} />
      <Route path="/purchase" element={<PurchasePage />} />
      <Route path="/share" element={<SharePage />} />
      <Route path="*" element={<Navigate to="/registration" replace />} />
    </Routes>
  );
}
