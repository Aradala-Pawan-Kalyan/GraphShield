import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionDetectionPage } from './pages/TransactionDetectionPage';
import { TransactionExplorerPage } from './pages/TransactionExplorerPage';
import { GraphVisualizationPage } from './pages/GraphVisualizationPage';
import { DatasetManagementPage } from './pages/DatasetManagementPage';
import { ModelTrainingPage } from './pages/ModelTrainingPage';
import { FraudAnalyticsPage } from './pages/FraudAnalyticsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';

const AppContent: React.FC = () => {
  const { user, token } = useAuth();
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState<string>('landing');
  const [graphFocusTxId, setGraphFocusTxId] = useState<number>(2987019);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);

  // Cross-module navigation handler
  const handleInspectGraph = (txId: number) => {
    setGraphFocusTxId(txId);
    setActiveTab('graph');
  };

  if (!token && !user) {
    return <LoginPage />;
  }

  const renderActivePage = () => {
    switch (activeTab) {
      case 'landing':
        return <LandingPage onNavigate={(tab) => setActiveTab(tab)} />;
      case 'dashboard':
        return (
          <DashboardPage
            onNavigateToDetection={() => setActiveTab('detection')}
            onNavigateToGraph={handleInspectGraph}
          />
        );
      case 'detection':
        return <TransactionDetectionPage onInspectGraph={handleInspectGraph} />;
      case 'explorer':
        return <TransactionExplorerPage onInspectTransaction={handleInspectGraph} />;
      case 'graph':
        return <GraphVisualizationPage initialTxId={graphFocusTxId} key={graphFocusTxId} />;
      case 'dataset':
        return <DatasetManagementPage />;
      case 'model':
        return <ModelTrainingPage />;
      case 'analytics':
        return <FraudAnalyticsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigateToDetection={() => setActiveTab('detection')} />;
    }
  };

  return (
    <div
      className={`flex min-h-screen font-sans antialiased transition-colors duration-200 ${
        isDark ? 'bg-[#0b0b0c] text-[#f5f5f5]' : 'bg-[#f8fafc] text-[#0f172a]'
      }`}
    >
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          activeTab={activeTab}
          onMobileMenuToggle={() => setIsMobileOpen(!isMobileOpen)}
        />
        {activeTab === 'landing' ? (
          <main className="flex-1 overflow-y-auto">
            {renderActivePage()}
          </main>
        ) : activeTab === 'graph' ? (
          <main className="flex-1 p-3 md:p-4 overflow-hidden w-full h-[calc(100vh-64px)] flex flex-col">
            {renderActivePage()}
          </main>
        ) : (
          <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
            {renderActivePage()}
          </main>
        )}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <AppContent />
      </ThemeProvider>
    </AuthProvider>
  );
}
