import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const RegistrationPage = lazy(() => import('./pages/RegistrationPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const TeamPage = lazy(() => import('./pages/TeamPage.jsx'));
const IncomePage = lazy(() => import('./pages/IncomePage.jsx'));
const WithdrawPage = lazy(() => import('./pages/WithdrawPage.jsx'));
const BankPage = lazy(() => import('./pages/BankPage.jsx'));
const RechargePage = lazy(() => import('./pages/RechargePage.jsx'));
const TaskPage = lazy(() => import('./pages/TaskPage.jsx'));
const InvitePage = lazy(() => import('./pages/InvitePage.jsx'));
const PurchasePage = lazy(() => import('./pages/PurchasePage.jsx'));
const SharePage = lazy(() => import('./pages/SharePage.jsx'));
const PaymentResultPage = lazy(() => import('./pages/PaymentResultPage.jsx'));

export default function App() {
  return (
    <Suspense fallback={
      <div className="route-loading" role="status" aria-label="Loading page">
        <span className="route-loading__spinner" aria-hidden="true" />
      </div>
    }>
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
        <Route path="/payment-result" element={<PaymentResultPage />} />
        <Route path="/share" element={<SharePage />} />
        <Route path="*" element={<Navigate to="/registration" replace />} />
      </Routes>
    </Suspense>
  );
}
