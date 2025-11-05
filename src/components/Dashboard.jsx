import React, { useState } from 'react';
import { Download, Mail, ChevronDown, Loader2 } from 'lucide-react';
import { useExportManager } from "../utils/exportPDF";

// --- StatCard Component ---
const StatCard = ({ title, count, items }) => {
  const getColorClass = (percentage) => {
    if (percentage >= 80) return 'bg-green-500';
    if (percentage >= 60) return 'bg-yellow-400';
    return 'bg-orange-400';
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="text-4xl font-bold text-cyan-500 mb-2">{count}</div>
      <div className="text-xl font-semibold mb-4 text-gray-700">{title}</div>
      {items.map((item, idx) => (
        <div key={idx} className="flex justify-between items-center mb-3">
          <span className="text-sm text-gray-700 font-medium">{item.label}</span>
          {item.percentage !== undefined ? (
            <div className="flex items-center gap-2">
              <div className="w-32 h-6 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full ${getColorClass(item.percentage)}`}
                  style={{ width: `${item.percentage}%` }}
                />
              </div>
              <span className="text-sm font-semibold text-gray-700 min-w-[45px]">{item.percentage}%</span>
            </div>
          ) : (
            <span className="text-sm font-semibold text-gray-700">{item.value}</span>
          )}
        </div>
      ))}
    </div>
  );
};

// --- DonutChart Component ---
const DonutChart = ({ title, total, passed, failed, notRun }) => {
  const passedPercent = total > 0 ? (passed / total) * 100 : 0;
  const failedPercent = total > 0 ? (failed / total) * 100 : 0;
  const dashLength = 251.327;

  return (
    <div className="bg-white rounded-lg shadow p-6 h-full flex flex-col">
      <div className="text-lg font-semibold text-gray-700 mb-6">{title}</div>
      <div className="relative w-64 h-64 mx-auto flex-shrink-0">
        <svg viewBox="0 0 100 100" className="transform -rotate-90">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="20" />
          {passed > 0 && (
            <circle
              cx="50" cy="50" r="40" fill="none" stroke="#10b981" strokeWidth="20"
              strokeDasharray={`${passedPercent * dashLength / 100} ${dashLength}`}
              strokeDashoffset="0"
            />
          )}
          {failed > 0 && (
            <circle
              cx="50" cy="50" r="40" fill="none" stroke="#ef4444" strokeWidth="20"
              strokeDasharray={`${failedPercent * dashLength / 100} ${dashLength}`}
              strokeDashoffset={`-${passedPercent * dashLength / 100}`}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-4xl font-bold text-gray-700">{total}</span>
        </div>
      </div>
      <div className="mt-6 space-y-2 flex-grow">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-500 rounded"></div>
          <span className="text-sm">Passed: {passed}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500 rounded"></div>
          <span className="text-sm">Failed: {failed}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-300 rounded"></div>
          <span className="text-sm">Not Run: {notRun}</span>
        </div>
      </div>
    </div>
  );
};

// Define sections metadata (for selection UI only)
const ALL_SECTIONS = [
  { id: 'stat-features', title: 'Features Summary', order: 1 },
  { id: 'stat-events', title: 'Page Events Summary', order: 2 },
  { id: 'stat-actions', title: 'User Actions Summary', order: 3 },
  { id: 'stat-pages', title: 'Pages Summary', order: 4 },
  { id: 'chart-feature', title: 'Feature Status', order: 5 },
  { id: 'chart-functional', title: 'Functional Status', order: 6 },
  { id: 'chart-user-action', title: 'User Action Status', order: 7 },
  { id: 'chart-regression', title: 'Regression Suite Status', order: 8 },
  { id: 'chart-smoke', title: 'Smoke Test Status', order: 9 },
  { id: 'chart-sanity', title: 'Sanity Test Status', order: 10 }
];

const Dashboard = () => {
  const [config] = useState({
    companyName: 'InfoQA',
    environment: 'Dev',
    reportTitle: 'InfoQA Dashboard Report'
  });

  const [dashboardData] = useState({
    features: { count: 71, requirements: 985, implementationCoverage: 87, testCoverage: 65 },
    pageEvents: { count: 2004, requirements: 3023, implementationCoverage: 100, testCoverage: 62 },
    userActions: { count: 2004, associatedOnlineBusiness: 113, requirementLinkage: 46, userActionTestSets: 37 },
    pages: { count: 342, uiElements: 2497, uiElementCoverage: 68, navigationSteps: 69 },
    featureStatus: { total: 71, passed: 0, failed: 0, notRun: 71 },
    functionalStatus: { total: 6006, passed: 1, failed: 0, notRun: 6005 },
    userActionStatus: { total: 1155, passed: 0, failed: 0, notRun: 1155 }
  });
  
  const [newStatuses] = useState({
    regressionStatus: { total: 450, passed: 320, failed: 130, notRun: 0 },
    smokeStatus: { total: 85, passed: 80, failed: 5, notRun: 0 },
    sanityStatus: { total: 30, passed: 25, failed: 5, notRun: 0 }
  });

  // Use the export hook
  const {
    selectedSections,
    showSelectionModal,
    includeHeader,
    loading,
    toggleSection,
    toggleSelectAll,
    openExportModal,
    closeExportModal,
    setIncludeHeader,
    handleExportPDF,
    getProgressText,
    selectedCount,
    totalCount,
    allSelected
  } = useExportManager(ALL_SECTIONS, config);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-8">
            <div className="text-xl font-semibold text-gray-900">InfoQA (Dev)</div>
            <nav className="flex gap-6">
              <button className="flex items-center gap-1 text-gray-700 hover:text-gray-900">
                Project <ChevronDown size={16} />
              </button>
              <button className="flex items-center gap-1 text-gray-700 hover:text-gray-900">
                Product <ChevronDown size={16} />
              </button>
              <button className="flex items-center gap-1 text-gray-700 hover:text-gray-900">
                Testing <ChevronDown size={16} />
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <Mail className="text-gray-600 cursor-pointer" size={20} />
            <div className="w-10 h-10 rounded-full bg-green-600 flex items-center justify-center text-white">
              U
            </div>
          </div>
        </div>
      </header>

      {/* Sub Navigation */}
      <nav className="bg-white border-b">
        <div className="flex px-6">
          <button className="px-4 py-4 font-semibold border-b-2 border-black">
            Dashboard
          </button>
          <button className="px-4 py-4 text-gray-600 hover:text-gray-900">
            Test Result
          </button>
          <button className="px-4 py-4 text-gray-600 hover:text-gray-900">
            UI Element
          </button>
          <button className="px-4 py-4 text-gray-600 hover:text-gray-900">
            Application
          </button>
          <button className="px-4 py-4 text-gray-600 hover:text-gray-900">
            User Activity
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="p-6">
        {/* Export Button */}
        <div className="mb-6 flex justify-end">
          <button
            onClick={openExportModal}
            className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white px-6 py-3 rounded-lg shadow-lg transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : <Download size={20} />}
            {loading ? getProgressText() : 'Export to PDF'}
          </button>
        </div>

        {/* Selection Modal */}
        {showSelectionModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-800">Select Sections to Export</h2>
                <p className="text-sm text-gray-600 mt-1">Choose which sections you want to include in your PDF report</p>
              </div>

              <div className="p-6 overflow-y-auto flex-grow">
                <div className="mb-4 pb-4 border-b border-gray-200">
                  <label className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-3 rounded-lg transition-colors">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="w-5 h-5 text-cyan-500 border-gray-300 rounded focus:ring-2 focus:ring-cyan-500"
                    />
                    <span className="font-semibold text-gray-800">Select All / Deselect All</span>
                  </label>
                </div>

                <div className="space-y-2">
                  {ALL_SECTIONS.map(section => (
                    <label
                      key={section.id}
                      className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-3 rounded-lg transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedSections[section.id] || false}
                        onChange={() => toggleSection(section.id)}
                        className="w-5 h-5 text-cyan-500 border-gray-300 rounded focus:ring-2 focus:ring-cyan-500"
                      />
                      <div className="flex-grow">
                        <div className="font-medium text-gray-800">{section.title}</div>
                        <div className="text-xs text-gray-500">Section {section.order}</div>
                      </div>
                    </label>
                  ))}
                </div>

                <div className="mt-4 p-3 bg-cyan-50 rounded-lg">
                  <p className="text-sm text-cyan-800">
                    <strong>{selectedCount}</strong> of {totalCount} sections selected
                  </p>
                </div>
              </div>

              <div className="p-4 border-t border-gray-200 flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={includeHeader}
                  onChange={(e) => setIncludeHeader(e.target.checked)}
                  className="w-5 h-5 text-cyan-500 border-gray-300 rounded focus:ring-2 focus:ring-cyan-500"
                />
                <span className="font-medium text-gray-800">
                  Include Dashboard Heading in PDF
                </span>
              </div>

              <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
                <button
                  onClick={closeExportModal}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExportPDF}
                  disabled={selectedCount === 0}
                  className="px-6 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Export Selected ({selectedCount})
                </button>
              </div>
            </div>
          </div>
        )}

        
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div id="stat-features">
            <StatCard
              title="Features"
              count={dashboardData.features.count}
              items={[
                { label: 'Requirements', value: dashboardData.features.requirements },
                { label: 'Implementation Coverage', percentage: dashboardData.features.implementationCoverage },
                { label: 'Test Coverage', percentage: dashboardData.features.testCoverage }
              ]}
            />
          </div>

          <div id="stat-events">
            <StatCard
              title="Page Events"
              count={dashboardData.pageEvents.count}
              items={[
                { label: 'Requirements', value: dashboardData.pageEvents.requirements },
                { label: 'Implementation Coverage', percentage: dashboardData.pageEvents.implementationCoverage },
                { label: 'Test Coverage', percentage: dashboardData.pageEvents.testCoverage }
              ]}
            />
          </div>

          <div id="stat-actions">
            <StatCard
              title="User Actions"
              count={dashboardData.userActions.count}
              items={[
                { label: 'Associated Online Business', value: dashboardData.userActions.associatedOnlineBusiness },
                { label: 'Requirement Linkage', percentage: dashboardData.userActions.requirementLinkage },
                { label: 'User Action Test Sets', percentage: dashboardData.userActions.userActionTestSets }
              ]}
            />
          </div>

          <div id="stat-pages">
            <StatCard
              title="Pages"
              count={dashboardData.pages.count}
              items={[
                { label: 'UI Elements', value: dashboardData.pages.uiElements },
                { label: 'UI Element Coverage', percentage: dashboardData.pages.uiElementCoverage },
                { label: 'Navigation Steps', percentage: dashboardData.pages.navigationSteps }
              ]}
            />
          </div>
        </div>

        {/* Charts Grid 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div id="chart-feature">
            <DonutChart
              title="Feature Latest Run Status"
              total={dashboardData.featureStatus.total}
              passed={dashboardData.featureStatus.passed}
              failed={dashboardData.featureStatus.failed}
              notRun={dashboardData.featureStatus.notRun}
            />
          </div>

          <div id="chart-functional">
            <DonutChart
              title="Functional Latest Run Status"
              total={dashboardData.functionalStatus.total}
              passed={dashboardData.functionalStatus.passed}
              failed={dashboardData.functionalStatus.failed}
              notRun={dashboardData.functionalStatus.notRun}
            />
          </div>

          <div id="chart-user-action">
            <DonutChart
              title="User Action Latest Run Status"
              total={dashboardData.userActionStatus.total}
              passed={dashboardData.userActionStatus.passed}
              failed={dashboardData.userActionStatus.failed}
              notRun={dashboardData.userActionStatus.notRun}
            />
          </div>
        </div>
        
        {/* Charts Grid 2 */}
        <h2 className="text-2xl font-semibold text-gray-800 mb-4 mt-8">Latest Test Suite Statuses</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div id="chart-regression">
            <DonutChart
              title="Regression Suite Run Status"
              total={newStatuses.regressionStatus.total}
              passed={newStatuses.regressionStatus.passed}
              failed={newStatuses.regressionStatus.failed}
              notRun={newStatuses.regressionStatus.notRun}
            />
          </div>
          
          <div id="chart-smoke">
            <DonutChart
              title="Smoke Test Run Status"
              total={newStatuses.smokeStatus.total}
              passed={newStatuses.smokeStatus.passed}
              failed={newStatuses.smokeStatus.failed}
              notRun={newStatuses.smokeStatus.notRun}
            />
          </div>
          
          <div id="chart-sanity">
            <DonutChart
              title="Sanity Test Run Status"
              total={newStatuses.sanityStatus.total}
              passed={newStatuses.sanityStatus.passed}
              failed={newStatuses.sanityStatus.failed}
              notRun={newStatuses.sanityStatus.notRun}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;