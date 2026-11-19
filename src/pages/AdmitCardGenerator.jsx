import React, { useState, useEffect } from 'react';
import { FileText, Printer, RefreshCw, Filter, AlertCircle, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api';

const AdmitCardGenerator = () => {
  // Dropdown options lists
  const [academicYears, setAcademicYears] = useState([]);
  const [classrooms, setClassrooms] = useState([]);

  // Exam Types dropdown list
  const examTypes = [
    { label: 'First Term Exam', value: 'FIRST_TERM' },
    { label: 'Second Term Exam', value: 'SECOND_TERM' },
    { label: 'Third Term Exam', value: 'THIRD_TERM' }

  ];

  // Selection state
  const [selection, setSelection] = useState({
    academicYearId: '',
    classroomId: '',
    examType: ''
  });

  // State management
  const [admitCards, setAdmitCards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [metaLoading, setMetaLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // 🗓️ Helper function to format date (e.g., 13th July 2026)
      const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString; // Fallback if already formatted

        const day = date.getDate();
        const getOrdinalSuffix = (n) => {
          const s = ["th", "st", "nd", "rd"];
          const v = n % 100;
          return s[(v - 20) % 10] || s[v] || s[0];
        };

        const months = [
          "January", "February", "March", "April", "May", "June",
          "July", "August", "September", "October", "November", "December"
        ];

        const month = months[date.getMonth()];
        const year = date.getFullYear();

        return `${day}${getOrdinalSuffix(day)} ${month} ${year}`;
      };

  // 🔄 Load Dropdown Metadata on Mount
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
        setMessage({ type: 'error', text: 'Failed to load Academic Years or Classrooms.' });
      } finally {
        setMetaLoading(false);
      }
    };
    loadMetadata();
  }, []);

  // 🔍 Fetch Admit Cards API Invoker
  const fetchAdmitCards = async () => {
    if (!selection.academicYearId || !selection.classroomId || !selection.examType) {
      setMessage({ type: 'error', text: 'Please select Academic Year, Classroom, and Exam Type.' });
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const endpoint = `/admit-cards?academicYearId=${selection.academicYearId}&classroomId=${selection.classroomId}&examType=${selection.examType}`;
      const responseData = await apiRequest(endpoint, 'GET');

      setAdmitCards(responseData || []);
      if (!responseData || responseData.length === 0) {
        setMessage({ type: 'error', text: 'No admit cards found for the selected criteria.' });
      }
    } catch (error) {
      console.error("Error generating admit cards:", error);
      setMessage({ type: 'error', text: error.message || 'Failed to generate admit cards.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchAdmitCards();
  };

  // 🖨️ Print Trigger
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-[#000] relative space-y-6">
      {/* Dynamic CSS styles with auto height for layout safety */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 5mm;
          }

          html, body {
            width: 210mm;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body * {
            visibility: hidden;
          }

          #printable-area, #printable-area * {
            visibility: visible;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          #printable-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 200mm !important;
            margin: 0 auto !important;
            padding: 0 !important;
            box-sizing: border-box !important;
            display: flex;
            flex-direction: column;
            gap: 6mm;
          }

          .no-print {
            display: none !important;
          }

          .admit-card-item {
            page-break-inside: avoid;
            break-inside: avoid;
            width: 100% !important;
            min-height: 80mm !important;
            height: auto !important;
            border: 2px solid #000 !important;
            box-shadow: none !important;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 5mm 6mm !important;
            box-sizing: border-box !important;
            overflow: visible !important;
          }
        }
      `}</style>

      {/* HEADER BAR (Hidden on Print) */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 no-print">
        <div className="flex items-center gap-2">
          <FileText className="text-emerald-600" size={22} />
          <h2 className="text-xl font-bold text-slate-800">Generate Admit Cards</h2>
        </div>
        {admitCards.length > 0 && (
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 transition flex items-center gap-2 shadow-sm"
          >
            <Printer size={16} /> Print Admit Cards
          </button>
        )}
      </div>

      {/* 🎛️ FILTER PANEL (Hidden on Print) */}
      <form onSubmit={handleSubmit} className="bg-slate-50 p-4 border border-slate-200 rounded-xl shadow-sm space-y-4 no-print">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
          <Filter size={14} /> Criteria Options
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Academic Year Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Academic Year</label>
            <select
              required
              value={selection.academicYearId}
              onChange={(e) => setSelection(prev => ({ ...prev, academicYearId: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white outline-none focus:border-emerald-500"
            >
              <option value="">-- Select Academic Year --</option>
              {academicYears.map(ay => (
                <option key={ay.id} value={ay.id}>{ay.name}</option>
              ))}
            </select>
          </div>

          {/* Classroom Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Classroom</label>
            <select
              required
              value={selection.classroomId}
              onChange={(e) => setSelection(prev => ({ ...prev, classroomId: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white outline-none focus:border-emerald-500"
            >
              <option value="">-- Select Classroom --</option>
              {classrooms.map(cls => (
                <option key={cls.id} value={cls.id}>{cls.name} {cls.section ? `(Sec: ${cls.section})` : ''}</option>
              ))}
            </select>
          </div>

          {/* Exam Type Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Exam Type</label>
            <select
              required
              value={selection.examType}
              onChange={(e) => setSelection(prev => ({ ...prev, examType: e.target.value }))}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white outline-none focus:border-emerald-500"
            >
              <option value="">-- Select Exam Type --</option>
              {examTypes.map(e => (
                <option key={e.value} value={e.value}>{e.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-between items-center pt-2 border-t border-slate-200/60">
          <div>
            {message.text && (
              <span className={`text-xs font-semibold flex items-center gap-1 ${
                message.type === 'error' ? 'text-rose-600' : 'text-emerald-600'
              }`}>
                {message.type === 'error' ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
                {message.text}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={loading || metaLoading}
            className="px-5 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-lg hover:bg-emerald-700 transition flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            {loading ? <RefreshCw size={16} className="animate-spin" /> : <FileText size={16} />}
            Generate Admit Cards
          </button>
        </div>
      </form>

      {/* 📄 PRINTABLE ADMIT CARDS CONTAINER */}
      <div id="printable-area" className="w-full max-w-[200mm] mx-auto space-y-4">
        {loading ? (
          <div className="p-16 text-center text-slate-500 text-sm flex flex-col items-center justify-center space-y-2 bg-white rounded-xl border border-slate-200 no-print">
            <RefreshCw size={28} className="animate-spin text-emerald-600" />
            <span className="font-medium animate-pulse">Generating Admit Cards...</span>
          </div>
        ) : admitCards.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-sm flex flex-col items-center justify-center space-y-1 bg-white rounded-xl border border-slate-200 no-print">
            <FileText size={32} className="text-slate-300 mb-1" />
            <span className="font-semibold text-slate-600">No Admit Cards Loaded</span>
            <span className="text-xs text-slate-400">Select parameters above and click 'Generate Admit Cards'.</span>
          </div>
        ) : (
          admitCards.map((card, index) => (
            <div
              key={card.id || index}
              className="admit-card-item bg-white border-2 border-slate-900 rounded-lg p-4 text-slate-900 shadow-sm relative w-full mb-4"
            >
              {/* Header Section */}
              <div>
                <div className="flex items-center justify-between border-b-2 border-slate-900 pb-2 mb-3">
                  <div className="flex items-center gap-3">
                    <img
                      src="/images/school-campus.png"
                      alt="School Logo"
                      className="w-12 h-12 object-contain shrink-0"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                    <div>
                      <h1 className="text-lg font-black uppercase tracking-wide text-black leading-tight">
                        RAGHUNATHGANJ RANI BHABANI VIDYANIKETAN
                      </h1>
                      <p className="text-[11px] font-semibold text-slate-700 leading-tight">
                        WBBSE & WBCHSE BOARD | Index No: E3-009 / H.S Code: 116410
                      </p>
                    </div>
                  </div>
                  <div className="bg-slate-900 text-white font-bold px-2.5 py-1 rounded text-[10px] uppercase tracking-wider shrink-0">
                    ADMIT CARD - {card.examName || selection.examType}
                  </div>
                </div>

                {/* Student Details Grid (Grid layout to prevent layout shift) */}
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 px-1 text-sm mb-4">
                  <div className="flex gap-2">
                    <span className="font-bold text-slate-700 whitespace-nowrap">Student Name:</span>
                    <span className="font-bold uppercase text-slate-900 truncate">{card.studentName}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-bold text-slate-700 whitespace-nowrap">Roll No:</span>
                    <span className="font-bold text-slate-900">#{card.rollNumber}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-bold text-slate-700 whitespace-nowrap">Class/Sec:</span>
                    <span className="font-bold text-slate-900">{card.className} ({card.sectionName})</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-bold text-slate-700 whitespace-nowrap">Academic Year:</span>
                    <span className="font-bold text-slate-900">{card.academicYear}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="font-bold text-slate-700 whitespace-nowrap">Exam Period:</span>
                    <span className="font-bold text-slate-900">from {formatDate(card.examStartDate)} to {formatDate(card.examEndDate)}</span>
                  </div>
                  <div className="flex gap-2 items-center">
                    <span className="font-bold text-slate-700 whitespace-nowrap">Hall No:</span>
                    <span className="border-b border-dotted border-slate-600 flex-1 h-4 inline-block"></span>
                  </div>
                </div>
              </div>

              {/* Footer Signatures (3 Column Layout: Exam Committee, HOD, Principal) */}
              <div className="grid grid-cols-3 gap-2 items-end ">
                {/* Examination Committee In-Charge */}
                <div className="text-center">
                  <div className="border-b-2 border-slate-700 w-4/5 mx-auto mb-1"></div>
                  <p className="text-[10px] font-bold text-slate-800">Exam Committee In-Charge</p>
                </div>



                {/* Principal Signature */}
                <div className="text-center relative">
                  <img
                    src="/images/principal-signature.png"
                    alt="Principal Signature"
                    className="absolute bottom-4 left-1/2 -translate-x-1/2 max-h-8 max-w-[100px] object-contain"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                  <div className="border-b-2 border-slate-700 w-4/5 mx-auto mb-1"></div>
                  <p className="text-[10px] font-bold text-slate-800">Principal's Signature</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AdmitCardGenerator;