import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet, Search, RefreshCw, Download, AlertCircle,
  ClipboardList, Phone, CheckCircle2, Clock, XCircle
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { apiRequest } from '../api';

const ClassYearlyFeeStatus = () => {
  // 🗂️ Metadata States
  const [academicYears, setAcademicYears] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [metaLoading, setMetaLoading] = useState(false);

  // 🎛️ Form States
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedClassroom, setSelectedClassroom] = useState('');

  // 📊 Report Data & Loading States
  const [reportData, setReportData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const monthShortNames = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  // 🔄 1. Load Dropdowns Metadata on Mount
  useEffect(() => {
    const loadMetadata = async () => {
      setMetaLoading(true);
      try {
        const [yearsData, classroomsData] = await Promise.all([
          apiRequest('/academic-years', 'GET'),
          apiRequest('/classrooms', 'GET')
        ]);
        setAcademicYears(yearsData || []);
        setClassrooms(classroomsData || []);
      } catch (error) {
        console.error("Error loading metadata:", error);
        setErrorMessage("Failed to load Academic Years or Classrooms.");
      } finally {
        setMetaLoading(false);
      }
    };
    loadMetadata();
  }, []);

  // 🔍 2. Fetch Yearly Fee Status Report
  const handleFetchReport = async (e) => {
    e.preventDefault();
    if (!selectedYear || !selectedClassroom) {
      setErrorMessage("Please select both Academic Year and Classroom.");
      return;
    }

    setLoading(true);
    setErrorMessage('');
    setReportData([]);

    try {
      const data = await apiRequest(
        `/fee/reports/class-yearly-fee-status?classroomId=${selectedClassroom}&academicYearId=${selectedYear}`,
        'GET'
      );
      setReportData(data || []);
    } catch (error) {
      console.error("Error fetching yearly fee status:", error);
      setErrorMessage(error.message || "Failed to fetch yearly fee status report.");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value || 0);
  };

  // PDF এর জন্য সাধারণ সংখ্যা ফরম্যাট (যেহেতু jsPDF-এর ডিফল্ট ফন্টে ₹ চিহ্ন অনেক সময় বক্স দেখায়)
  const formatPdfAmount = (value) => {
    return Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
  };

  const getClassroomLabel = () => {
    const cls = classrooms.find(c => String(c.id) === String(selectedClassroom));
    return cls ? `${cls.name} (Sec ${cls.section})` : `Class #${selectedClassroom}`;
  };

  const getAcademicYearLabel = () => {
    const ay = academicYears.find(y => String(y.id) === String(selectedYear));
    return ay ? ay.name : `Year #${selectedYear}`;
  };

  // Helper to get specific month data for a student
  const getMonthStatus = (monthlyList, monthNumber) => {
    if (!monthlyList) return null;
    return monthlyList.find(m => m.month === monthNumber) || null;
  };

  // 🎨 Status Badge Renderer for UI
  const renderStatusBadge = (monthData) => {
    if (!monthData) {
      return <span className="text-[10px] text-slate-300 font-medium">—</span>;
    }

    const status = (monthData.status || '').toUpperCase();

    if (status === 'PAID') {
      return (
        <div className="flex flex-col items-center">
          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
            PAID
          </span>
          <span className="text-[9px] text-emerald-600 font-mono mt-0.5">
            {formatCurrency(monthData.totalPaid)}
          </span>
        </div>
      );
    }

    if (status === 'PARTIAL') {
      return (
        <div className="flex flex-col items-center">
          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px] font-bold">
            PARTIAL
          </span>
          <span className="text-[9px] text-rose-600 font-mono mt-0.5">
            Due: {formatCurrency(monthData.totalBalance)}
          </span>
        </div>
      );
    }

    if (status === 'DUE' || status === 'UNPAID' || monthData.totalBalance > 0) {
      return (
        <div className="flex flex-col items-center">
          <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
            DUE
          </span>
          <span className="text-[9px] text-rose-600 font-mono mt-0.5">
            {formatCurrency(monthData.totalBalance)}
          </span>
        </div>
      );
    }

    return (
      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
        {status || 'N/A'}
      </span>
    );
  };

  // 📄 3. Generate & Download Landscape PDF
  const handleDownloadPDF = () => {
    if (reportData.length === 0) return;

    const doc = new jsPDF('landscape', 'mm', 'a4');
    const classLabel = getClassroomLabel();
    const yearLabel = getAcademicYearLabel();

    // Title & Metadata
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text('Class Yearly Fee Status Report', 14, 15);

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Classroom: ${classLabel}   |   Academic Year: ${yearLabel}   |   Generated: ${new Date().toLocaleDateString('en-IN')}`, 14, 21);

    // Table Columns
    const head = [[
      'Roll',
      'Student & Parent Info',
      ...monthShortNames,
      'Payable',
      'Paid',
      'Balance'
    ]];

    // Table Rows
    const body = reportData.map(student => {
      const monthCells = monthShortNames.map((_, idx) => {
        const m = getMonthStatus(student.monthlyStatus, idx + 1);
        if (!m) return '-';
        const status = (m.status || '').toUpperCase();
        if (status === 'PAID') return `PAID\n(${formatPdfAmount(m.totalPaid)})`;
        if (status === 'PARTIAL') return `PART\nD:${formatPdfAmount(m.totalBalance)}`;
        if (status === 'DUE' || status === 'UNPAID' || m.totalBalance > 0) {
          return `DUE\n(${formatPdfAmount(m.totalBalance)})`;
        }
        return status || '-';
      });

      const studentInfo = `${student.studentName}\nAdm: ${student.admissionNumber || 'N/A'}\nF: ${student.fatherName || '-'} (${student.fatherPhoneNumber || '-'})`;

      return [
        student.rollNumber || '-',
        studentInfo,
        ...monthCells,
        formatPdfAmount(student.grandTotalPayable),
        formatPdfAmount(student.grandTotalPaid),
        formatPdfAmount(student.grandTotalBalance)
      ];
    });

    // Summary Totals Row
    const totalPayable = reportData.reduce((sum, s) => sum + Number(s.grandTotalPayable || 0), 0);
    const totalPaid = reportData.reduce((sum, s) => sum + Number(s.grandTotalPaid || 0), 0);
    const totalBalance = reportData.reduce((sum, s) => sum + Number(s.grandTotalBalance || 0), 0);

    body.push([
      '',
      'GRAND TOTAL',
      ...Array(12).fill(''),
      formatPdfAmount(totalPayable),
      formatPdfAmount(totalPaid),
      formatPdfAmount(totalBalance)
    ]);

    autoTable(doc, {
      startY: 26,
      head: head,
      body: body,
      theme: 'grid',
      styles: {
        fontSize: 6.5,
        cellPadding: 1.8,
        valign: 'middle',
        halign: 'center',
        lineColor: [226, 232, 240],
        lineWidth: 0.2
      },
      headStyles: {
        fillColor: [15, 23, 42], // slate-900
        textColor: [255, 255, 255],
        fontSize: 7,
        fontStyle: 'bold'
      },
      columnStyles: {
        0: { cellWidth: 10, fontStyle: 'bold' },
        1: { cellWidth: 38, halign: 'left' },
        14: { cellWidth: 16, halign: 'right', fontStyle: 'bold' },
        15: { cellWidth: 16, halign: 'right', fontStyle: 'bold', textColor: [5, 150, 105] },
        16: { cellWidth: 16, halign: 'right', fontStyle: 'bold', textColor: [225, 29, 72] }
      },
      didParseCell: function (data) {
        if (data.section === 'body' && data.column.index >= 2 && data.column.index <= 13) {
          const text = String(data.cell.raw || '');
          if (text.startsWith('PAID')) {
            data.cell.styles.fillColor = [236, 253, 245];
            data.cell.styles.textColor = [4, 120, 87];
          } else if (text.startsWith('DUE')) {
            data.cell.styles.fillColor = [255, 241, 242];
            data.cell.styles.textColor = [190, 18, 60];
          } else if (text.startsWith('PART')) {
            data.cell.styles.fillColor = [255, 251, 235];
            data.cell.styles.textColor = [180, 83, 9];
          }
        }
        // Style Grand Total row
        if (data.section === 'body' && data.row.index === body.length - 1) {
          data.cell.styles.fillColor = [241, 245, 249];
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = [15, 23, 42];
        }
      }
    });

    const safeClassName = classLabel.replace(/[^a-zA-Z0-9]/g, '_');
    const safeYearName = yearLabel.replace(/[^a-zA-Z0-9]/g, '_');
    doc.save(`Yearly_Fee_Status_${safeClassName}_${safeYearName}.pdf`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="text-emerald-600" size={22} />
          <h2 className="text-xl font-bold text-slate-800">Class Yearly Fee Status (12 Months)</h2>
        </div>

        {reportData.length > 0 && (
          <button
            onClick={handleDownloadPDF}
            className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition flex items-center justify-center gap-2 shadow-sm"
          >
            <Download size={14} /> Download PDF Report
          </button>
        )}
      </div>

      {/* 🎛️ FILTER PANEL */}
      <form onSubmit={handleFetchReport} className="bg-slate-50 p-4 border border-slate-200 rounded-xl shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* Academic Year Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Academic Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white outline-none focus:border-emerald-500"
            >
              <option value="">Select Academic Year</option>
              {academicYears.map(ay => (
                <option key={ay.id} value={ay.id}>{ay.name}</option>
              ))}
            </select>
          </div>

          {/* Single Classroom Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Classroom</label>
            <select
              value={selectedClassroom}
              onChange={(e) => setSelectedClassroom(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white outline-none focus:border-emerald-500"
            >
              <option value="">Select Classroom</option>
              {classrooms.map(cls => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} - Section {cls.section}
                </option>
              ))}
            </select>
          </div>

        </div>

        {errorMessage && (
          <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-lg flex items-center gap-1.5">
            <AlertCircle size={14} /> {errorMessage}
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-200/60">
          <button
            type="submit"
            disabled={loading || metaLoading}
            className="px-6 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 disabled:bg-slate-300 transition flex items-center gap-2 shadow-sm"
          >
            {loading ? <RefreshCw size={14} className="animate-spin" /> : <Search size={14} />}
            Load Yearly Status
          </button>
        </div>
      </form>

      {/* 📊 DATA TABLE */}
      {loading ? (
        <div className="p-16 text-center text-slate-500 text-sm flex flex-col items-center justify-center space-y-2">
          <RefreshCw size={28} className="animate-spin text-emerald-600" />
          <span className="font-medium animate-pulse">Loading 12-month fee records...</span>
        </div>
      ) : reportData.length === 0 ? (
        <div className="p-16 text-center text-slate-400 text-sm border border-dashed border-slate-200 rounded-xl bg-white flex flex-col items-center justify-center">
          <ClipboardList size={32} className="text-slate-300 mb-1" />
          <span className="font-semibold text-slate-500">No Records Found</span>
          <p className="text-xs text-slate-400 mt-1">Select an Academic Year and Classroom above to view the yearly fee matrix.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {/* Summary Bar */}
          <div className="bg-slate-900 text-white p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-base">{getClassroomLabel()}</h3>
              <p className="text-xs text-slate-400">
                Academic Year: {getAcademicYearLabel()} • Total Students: {reportData.length}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                <span className="text-slate-400 mr-2">Total Payable:</span>
                <span className="font-mono font-bold text-white">
                  {formatCurrency(reportData.reduce((acc, s) => acc + Number(s.grandTotalPayable || 0), 0))}
                </span>
              </div>
              <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                <span className="text-slate-400 mr-2">Total Paid:</span>
                <span className="font-mono font-bold text-emerald-400">
                  {formatCurrency(reportData.reduce((acc, s) => acc + Number(s.grandTotalPaid || 0), 0))}
                </span>
              </div>
              <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                <span className="text-slate-400 mr-2">Total Balance:</span>
                <span className="font-mono font-bold text-rose-400">
                  {formatCurrency(reportData.reduce((acc, s) => acc + Number(s.grandTotalBalance || 0), 0))}
                </span>
              </div>
            </div>
          </div>

          {/* 12-Month Matrix Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1200px]">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-[11px] uppercase border-b border-slate-200 font-semibold tracking-wider">
                  <th className="py-3 px-3 w-14 text-center">Roll</th>
                  <th className="py-3 px-3 min-w-[200px]">Student & Guardian</th>
                  {monthShortNames.map(m => (
                    <th key={m} className="py-3 px-2 text-center border-l border-slate-100">{m}</th>
                  ))}
                  <th className="py-3 px-3 text-right border-l border-slate-200 bg-slate-100/50">Payable</th>
                  <th className="py-3 px-3 text-right bg-emerald-50/40 text-emerald-700">Paid</th>
                  <th className="py-3 px-3 text-right bg-rose-50/40 text-rose-700">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {reportData.map((student) => (
                  <tr key={student.enrollmentId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 text-center font-mono font-bold text-slate-500">
                      #{student.rollNumber || 'N/A'}
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{student.studentName}</div>
                      <div className="text-[11px] text-slate-500">Adm: {student.admissionNumber || 'N/A'}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                        <span>F: {student.fatherName || 'N/A'}</span>
                        {student.fatherPhoneNumber && (
                          <span className="inline-flex items-center gap-0.5 text-slate-500 font-medium">
                            • <Phone size={9} /> {student.fatherPhoneNumber}
                          </span>
                        )}
                      </div>
                    </td>

                    {monthShortNames.map((_, idx) => {
                      const monthData = getMonthStatus(student.monthlyStatus, idx + 1);
                      return (
                        <td key={idx} className="py-2 px-1.5 text-center border-l border-slate-100">
                          {renderStatusBadge(monthData)}
                        </td>
                      );
                    })}

                    <td className="py-3 px-3 text-right font-mono font-semibold border-l border-slate-200 bg-slate-50/40">
                      {formatCurrency(student.grandTotalPayable)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 bg-emerald-50/20">
                      {formatCurrency(student.grandTotalPaid)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-rose-600 bg-rose-50/20">
                      {formatCurrency(student.grandTotalBalance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClassYearlyFeeStatus;