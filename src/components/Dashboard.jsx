import React, { useState, useEffect } from 'react';
import { Download, Mail, ChevronDown } from 'lucide-react';
import html2canvas from 'html2canvas'; 
import { exportPDF } from "../utils/exportPDF";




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
                            <span className="text-sm font-semibold text-gray-700 min-w-[45px]">{item.percentage} %</span>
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
    const passedPercent = (passed / total) * 100;
    const failedPercent = (failed / total) * 100;

    return (
        <div className="bg-white rounded-lg shadow p-6">
            <div className="text-lg font-semibold text-gray-700 mb-6">{title}</div>
            <div className="relative w-64 h-64 mx-auto">
                <svg viewBox="0 0 100 100" className="transform -rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="20" />
                    {passed > 0 && (
                        <circle
                            cx="50"
                            cy="50"
                            r="40"
                            fill="none"
                            stroke="#10b981"
                            strokeWidth="20"
                            strokeDasharray={`${passedPercent * 2.51} 251`}
                            strokeDashoffset="0"
                        />
                    )}
                    {failed > 0 && (
                        <circle
                            cx="50"
                            cy="50"
                            r="40"
                            fill="none"
                            stroke="#ef4444"
                            strokeWidth="20"
                            strokeDasharray={`${failedPercent * 2.51} 251`}
                            strokeDashoffset={`-${passedPercent * 2.51}`}
                        />
                    )}
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl font-bold text-gray-700">{total}</span>
                </div>
            </div>
            <div className="mt-6 space-y-2">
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

// --- Dashboard Component ---
const Dashboard = () => {
    const [dashboardData] = useState({
        features: { count: 71, requirements: 985, implementationCoverage: 87, testCoverage: 65 },
        pageEvents: { count: 2004, requirements: 3023, implementationCoverage: 100, testCoverage: 62 },
        userActions: { count: 2004, associatedOnlineBusiness: 113, requirementLinkage: 46, userActionTestSets: 37 },
        pages: { count: 342, uiElements: 2497, uiElementCoverage: 68, navigationSteps: 69 },
        featureStatus: { total: 71, passed: 0, failed: 0, notRun: 71 },
        functionalStatus: { total: 6006, passed: 1, failed: 0, notRun: 61 },
        userActionStatus: { total: 1155, passed: 0, failed: 0, notRun: 1155 }
    });

    const [loading, setLoading] = useState(false);

    // --- Dynamic Image Capture Logic ---
    const handleExportPDF = async () => { // 👈 MUST be async
        setLoading(true);

        try {
            // 1. Find ALL elements marked for export
            const exportElements = document.querySelectorAll('.js-export-section');

            if (exportElements.length === 0) {
                alert("No exportable sections found. Ensure components are wrapped with class='js-export-section'.");
                setLoading(false);
                return;
            }

            const capturePromises = Array.from(exportElements).map(async (element, index) => {
                const title = element.getAttribute('data-export-title') || `Section ${index + 1}`;

                // 2. Capture the element's image with specific options
                const canvas = await html2canvas(element, { 
                    scale: 2, 
                    scrollY: -window.scrollY, 
                    scrollX: 0,
                    windowWidth: document.documentElement.offsetWidth,
                    useCORS: true 
                });
                
                const imageData = canvas.toDataURL('image/png');
                
                // 3. Calculate dynamic PDF height to maintain aspect ratio
                const pdfWidth = 180; // A4 content width in mm
                const aspectRatio = canvas.height / canvas.width;
                const pdfHeight = pdfWidth * aspectRatio;

                return {
  imageData,
  title,
  width: canvas.width,
  height: canvas.height
};

            });
            
            // Wait for all image captures to finish
            const capturedSections = await Promise.all(capturePromises);
            
            // 4. Export the array of captured images
           exportPDF(capturedSections, "InfoQA Dashboard Report");
 // Pass array of captured sections

        } catch (error) {
            console.error('Error exporting PDF:', error);
            alert('Failed to export PDF. Please try again.');
        } finally {
            setLoading(false);
        }
    };
    
    // ... (Loading state UI remains the same)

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
                        onClick={handleExportPDF}
                        className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white px-6 py-3 rounded-lg shadow-lg transition-colors font-semibold"
                        disabled={loading}
                    >
                        <Download size={20} />
                        {loading ? 'Generating...' : 'Export to PDF'}
                    </button>
                </div>

                {/* Stats Grid: WRAPPER DIVS ADDED HERE */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    
                    <div className="js-export-section" data-export-title="Summary: Features">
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
                    
                    <div className="js-export-section" data-export-title="Summary: Page Events">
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
                    
                    <div className="js-export-section" data-export-title="Summary: User Actions">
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
                    
                    <div className="js-export-section" data-export-title="Summary: Pages">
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

                {/* Charts Grid: WRAPPER DIVS ADDED HERE */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    <div className="js-export-section" data-export-title="Feature Latest Run Status Visual">
                        <DonutChart
                            title="Feature Latest Run Status"
                            total={dashboardData.featureStatus.total}
                            passed={dashboardData.featureStatus.passed}
                            failed={dashboardData.featureStatus.failed}
                            notRun={dashboardData.featureStatus.notRun}
                        />
                    </div>
                    
                    <div className="js-export-section" data-export-title="Functional Latest Run Status Visual">
                        <DonutChart
                            title="Functional Latest Run Status"
                            total={dashboardData.functionalStatus.total}
                            passed={dashboardData.functionalStatus.passed}
                            failed={dashboardData.functionalStatus.failed}
                            notRun={dashboardData.functionalStatus.notRun}
                        />
                    </div>
                    
                    <div className="js-export-section" data-export-title="User Action Latest Run Status Visual">
                        <DonutChart
                            title="User Action Latest Run Status"
                            total={dashboardData.userActionStatus.total}
                            passed={dashboardData.userActionStatus.passed}
                            failed={dashboardData.userActionStatus.failed}
                            notRun={dashboardData.userActionStatus.notRun}
                        />
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;