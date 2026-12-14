/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import MachineList from "./pages/MachineList";
import MachineDetail from "./pages/MachineDetail";
import MachineForm from "./pages/MachineForm";
import UserManual from "./pages/UserManual";
import Inventory from "./pages/Inventory";
import KPIDashboard from "./pages/KPIDashboard";
import WorkOrders from "./pages/WorkOrders";
import OperatingHours from "./pages/OperatingHours";
import KnowledgeBase from "./pages/KnowledgeBase";
import Settings from "./pages/Settings";
import UsersPage from "./pages/UsersPage";
import LoginPage from "./pages/LoginPage";
import FactoryMap from "./pages/FactoryMap";
import AndonBoard from "./pages/AndonBoard";
import AssetTagsPrint from "./pages/AssetTagsPrint";
import { useAuth } from "./context/AuthContext";
import { Factory } from "lucide-react";

export default function App() {
  const { user, loading } = useAuth();

  // Show a brief pleasant splash only during the initial fractions of a second
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100" dir="rtl">
        <div className="inline-flex p-4 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 mb-3 animate-pulse">
          <Factory className="w-10 h-10" />
        </div>
        <div className="font-bold text-sm text-slate-300">در حال بارگذاری سامانه نت کارخانه...</div>
      </div>
    );
  }

  // If user is not authenticated, show the initial LoginPage immediately
  if (!user) {
    return <LoginPage />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="machines" element={<MachineList />} />
          <Route path="machines/new" element={<MachineForm />} />
          <Route path="machines/edit/:id" element={<MachineForm />} />
          <Route path="machines/:id" element={<MachineDetail />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="work-orders" element={<WorkOrders />} />
          <Route path="kpi" element={<KPIDashboard />} />
          <Route path="operating-hours" element={<OperatingHours />} />
          <Route path="factory-map" element={<FactoryMap />} />
          <Route path="andon" element={<AndonBoard />} />
          <Route path="asset-tags" element={<AssetTagsPrint />} />
          <Route path="knowledge-base" element={<KnowledgeBase />} />
          <Route path="manual" element={<UserManual />} />
          <Route path="settings" element={<Settings />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
