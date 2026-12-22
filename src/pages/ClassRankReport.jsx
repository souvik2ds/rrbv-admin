import React, { useState, useEffect } from 'react';
import {
  Search, Trophy, AlertCircle, X, RefreshCw, Users
} from 'lucide-react';
import { apiRequest } from '../api';

const EXAM_OPTIONS = [
  { value: 'FIRST_TERM', label: 'First Term' },
  { value: 'SECOND_TERM', label: 'Second Term' },
  { value: 'THIRD_TERM', label: 'Third Term' }
];

const ClassRankReport = () => {
  // Dropdown options states
  const [academicYears, setAcademicYears] = useState([]);
  const [classrooms, setClassrooms] = useState([]);

  // Selection states
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('');
  const [selectedClassroom, setSelectedClassroom] = useState('');
  const [selectedExamType, setSelectedExamType] = useState('');

  // Report Data & Loading states
  const [reports, setReports] = useState([]);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Message / Alert State
  const [message, setMessage] = useState({ type: '', text: '' });

  // 1. Initial Load for Academic Years & Active Classrooms
  useEffect(() => {
    const fetchDropdownData = async () => {
      setFetchLoading(true);
      setMessage({ type: '', text: '' });
      try {
        const [yearsData, classroomsData] = await Promise.all([
          apiRequest('/academic-years', 'GET'),
          apiRequest('/classrooms/active', 'GET')
        ]);

        setAcademicYears(yearsData || []);
        setClassrooms(classroomsData || []);
      } catch (error) {
        console.error(error);
        setMessage({ type: 'error', text: 'Failed to load initial metadata.' });
      } finally {
        setFetchLoading(false);
      }
    };

    fetchDropdownData();
  }, []);

  // 2. Fetch Class Rank Report
  const fetchClassRankReport = async (e) => {
    if (e) e.preventDefault();
    if (!selectedAcademicYear || !selectedClassroom || !selectedExamType) {
      setMessage({
        type: 'error',
        text: 'Please select Academic Session, Classroom, and Exam first.'
      });
      return;
    }

    setFetchLoading(true);
    setHasSearched(true);
    setMessage({ type: '', text: '' });
    try {
      const data = await apiRequest(
        `/results/class-rank-report?academicYearId=${selectedAcademicYear}&classroomId=${selectedClassroom}&examType=${selectedExamType}`,
        'GET'
      );
      setReports(data || []);
    } catch (error) {
      console.error(error);
      setMessage({
        type: 'error',
        text: error.message || 'Failed to fetch class rank report.'
      });
      setReports([]);
    } finally {
      setFetchLoading(false);
    }
  };

  // Helper to calculate percentage safely
  const calculatePercentage = (obtained, max) => {
    if (obtained == null || max == null || Number(max) === 0) return '-';
    return `${((Number(obtained) / Number(max)) * 100).toFixed(2)}%`;
  };

  // Helper for Rank Badge styling
  const getRankBadgeClass = (rank) => {
    if (rank === 1) return 'bg-amber-100 text-amber-800 border border-amber-300';
    if (rank === 2) return 'bg-slate-200 text-slate-800 border border-slate-300';
    if (rank === 3) return 'bg-orange-100 text-orange-800 border border-orange-300';
    return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex justify-between items-center border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Trophy className="text-emerald-600" size={22} /> Class Rank Report
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Select Academic Session, Classroom, and Exam to view student details, marks, and ranks.
          </p>
        </div>
      </div>

      {/* Message Alerts */}
      {message.text && (
        <div
          className={`p-4 rounded-lg text-sm font-medium border flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage({ type: '', text: '' })}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Filter Box */}
      <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-600 mb-4 flex items-center gap-2">
          <Search size={16} className="text-emerald-600" /> Filter Rank Report
        </h3>

        <form
          onSubmit={fetchClassRankReport}
          className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
        >
          {/* Academic Session Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Academic Session *
            </label>
            <select
              required
              value={selectedAcademicYear}
              onChange={(e) => setSelectedAcademicYear(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              <option value="">Select Academic Session</option>
              {academicYears.map((ay) => (
                <option key={ay.id} value={ay.id}>
                  {ay.name} {ay.active ? '(Active)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Active Classroom Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Classroom *
            </label>
            <select
              required
              value={selectedClassroom}
              onChange={(e) => setSelectedClassroom(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              <option value="">Select Classroom</option>
              {classrooms.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} (Sec: {cls.section})
                </option>
              ))}
            </select>
          </div>

          {/* Exam Type Dropdown */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              Exam *
            </label>
            <select
              required
              value={selectedExamType}
              onChange={(e) => setSelectedExamType(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              <option value="">Select Exam</option>
              {EXAM_OPTIONS.map((exam) => (
                <option key={exam.value} value={exam.value}>
                  {exam.label}
                </option>
              ))}
            </select>
          </div>

          {/* Get Results Button */}
          <button
            type="submit"
            disabled={fetchLoading}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-4 rounded-lg text-sm transition flex items-center justify-center gap-2 h-fit disabled:opacity-50"
          >
            <Search size={16} /> {fetchLoading ? 'Loading...' : 'Get Results'}
          </button>
        </form>
      </div>

      {/* Rank Report Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-slate-700 text-sm uppercase">
              Student Rank List
            </h3>
            {reports.length > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <Users size={12} /> {reports.length}{' '}
                {reports.length === 1 ? 'Student' : 'Students'}
              </span>
            )}
          </div>

          {selectedAcademicYear && selectedClassroom && selectedExamType && hasSearched && (
            <button
              onClick={fetchClassRankReport}
              className="text-xs text-slate-600 hover:text-slate-900 bg-white border border-slate-300 px-3 py-1 rounded-md flex items-center gap-1.5 transition"
            >
              <RefreshCw size={12} className={fetchLoading ? 'animate-spin' : ''} /> Refresh List
            </button>
          )}
        </div>

        {fetchLoading ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Loading class rank report...
          </div>
        ) : reports.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            {!hasSearched ? (
              <p>Please select Academic Session, Classroom, and Exam above, then click Get Results.</p>
            ) : (
              <p>No rank report found for the selected criteria.</p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-xs uppercase border-b border-slate-200">
                  <th className="py-3 px-4 text-center">Rank</th>
                  <th className="py-3 px-4 text-center">Roll No.</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Father's Name</th>
                  <th className="py-3 px-4">Mother's Name</th>
                  <th className="py-3 px-4">Class / Section</th>
                  <th className="py-3 px-4 text-right">Marks Obtained</th>
                  <th className="py-3 px-4 text-right">Total Max Marks</th>
                  <th className="py-3 px-4 text-center">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {reports.map((student) => (
                  <tr
                    key={student.studentEnrollmentId}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    {/* Exam Rank */}
                    <td className="py-3 px-4 text-center">
                      {student.examRank != null ? (
                        <span
                          className={`inline-flex items-center justify-center min-w-[2.25rem] px-2.5 py-0.5 rounded-full text-xs font-bold ${getRankBadgeClass(
                            student.examRank
                          )}`}
                        >
                          #{student.examRank}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>

                    {/* Roll Number */}
                    <td className="py-3 px-4 text-center font-mono text-xs font-semibold text-slate-700">
                      {student.currentRollNumber ?? '-'}
                    </td>

                    {/* Student Name */}
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {student.studentName}
                    </td>

                    {/* Father Name */}
                    <td className="py-3 px-4 text-slate-700">
                      {student.fatherName || '-'}
                    </td>

                    {/* Mother Name */}
                    <td className="py-3 px-4 text-slate-700">
                      {student.motherName || '-'}
                    </td>

                    {/* Class & Section */}
                    <td className="py-3 px-4 text-slate-700">
                      {student.className}{' '}
                      {student.section && (
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-xs ml-1">
                          Sec: {student.section}
                        </span>
                      )}
                    </td>

                    {/* Total Marks Obtained */}
                    <td className="py-3 px-4 text-right font-semibold text-slate-900 font-mono">
                      {student.totalMarksObtained ?? '-'}
                    </td>

                    {/* Total Max Marks */}
                    <td className="py-3 px-4 text-right text-slate-600 font-mono">
                      {student.totalMaxMarks ?? '-'}
                    </td>

                    {/* Percentage */}
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        {calculatePercentage(
                          student.totalMarksObtained,
                          student.totalMaxMarks
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClassRankReport;