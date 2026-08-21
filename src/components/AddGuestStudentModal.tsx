import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Users,
  UserCheck,
  Sparkles,
  AlertTriangle,
  Building,
  CheckCircle2,
  Calendar,
  BookOpen,
  Plus
} from 'lucide-react';
import { Student, ClassGroup, Subject, AttendanceRecord, MakeupRecord } from '../types';

interface AddGuestStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentClassId: string;
  currentSubject: Subject;
  currentLessonName: string;
  currentLessonType: 'Lý thuyết' | 'Thực hành';
  currentTeam: 'Cả lớp' | 'Tổ 1' | 'Tổ 2';
  selectedDate: string;
  classes: ClassGroup[];
  allStudents: Student[];
  allSubjects: Subject[];
  attendanceRecords: AttendanceRecord[];
  makeupRecords: MakeupRecord[];
  onAddGuestStudents: (guests: Array<{
    student: Student;
    notes?: string;
  }>) => void;
}

export const AddGuestStudentModal: React.FC<AddGuestStudentModalProps> = ({
  isOpen,
  onClose,
  currentClassId,
  currentSubject,
  currentLessonName,
  currentLessonType,
  currentTeam,
  selectedDate,
  classes,
  allStudents,
  allSubjects,
  attendanceRecords,
  makeupRecords,
  onAddGuestStudents
}) => {
  const otherClasses = classes.filter(c => c.id !== currentClassId);
  const [selectedSourceClassId, setSelectedSourceClassId] = useState<string>(
    otherClasses[0]?.id || ''
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [customNotes, setCustomNotes] = useState(`Học bù ${currentLessonName} cùng lớp ${classes.find(c => c.id === currentClassId)?.name || ''}`);

  if (!isOpen) return null;

  // Smart suggestions: Find students from other classes who missed this subject / lesson
  const suggestedStudents = useMemo(() => {
    // Find absences in subjects with matching name
    const matchingSubjectIds = allSubjects
      .filter(s => s.name.trim().toLowerCase() === currentSubject.name.trim().toLowerCase())
      .map(s => s.id);

    const relevantAbsences = attendanceRecords.filter(r => {
      // Must be from another class
      if (r.classId === currentClassId) return false;
      // Must be absent
      if (r.status !== 'Vắng có phép' && r.status !== 'Vắng không phép') return false;
      // Must match subject name
      if (!matchingSubjectIds.includes(r.subjectId)) return false;

      // Check if already made up
      const hasMadeUp = makeupRecords.some(
        m => m.studentId === r.studentId && 
             (m.subjectName?.toLowerCase() === currentSubject.name.toLowerCase() || m.subjectId === r.subjectId)
      );

      return !hasMadeUp;
    });

    const suggestions: Array<{
      student: Student;
      absenceRecord: AttendanceRecord;
    }> = [];

    relevantAbsences.forEach(abs => {
      const st = allStudents.find(s => s.id === abs.studentId);
      if (st && !suggestions.some(item => item.student.id === st.id)) {
        suggestions.push({
          student: st,
          absenceRecord: abs
        });
      }
    });

    return suggestions;
  }, [allSubjects, currentSubject, attendanceRecords, currentClassId, makeupRecords, allStudents]);

  // Filter students from the selected source class
  const classStudents = allStudents.filter(s => {
    if (s.classId !== selectedSourceClassId) return false;
    if (!searchTerm.trim()) return true;
    const matchName = s.fullName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCode = s.studentCode.toLowerCase().includes(searchTerm.toLowerCase());
    return matchName || matchCode;
  });

  const toggleStudentSelection = (studentId: string) => {
    if (selectedStudentIds.includes(studentId)) {
      setSelectedStudentIds(selectedStudentIds.filter(id => id !== studentId));
    } else {
      setSelectedStudentIds([...selectedStudentIds, studentId]);
    }
  };

  const handleAddSingleSuggested = (student: Student, absence: AttendanceRecord) => {
    const note = `Học bù bài vắng ngày ${absence.date} (${absence.lessonName || currentLessonName})`;
    onAddGuestStudents([{ student, notes: note }]);
    onClose();
  };

  const handleConfirmAddSelected = () => {
    const chosenStudents = allStudents.filter(s => selectedStudentIds.includes(s.id));
    if (chosenStudents.length === 0) return;

    onAddGuestStudents(
      chosenStudents.map(student => ({
        student,
        notes: customNotes
      }))
    );
    onClose();
  };

  const currentClassName = classes.find(c => c.id === currentClassId)?.name || 'Lớp';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg sm:text-xl text-white tracking-tight">
                Thêm Sinh viên Học bù vào Buổi học
              </h3>
              <p className="text-xs text-indigo-100 font-medium">
                Buổi học: <strong className="text-white">{currentSubject.name}</strong> • {currentLessonName} • Lớp <strong className="text-white">{currentClassName}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-xl transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          
          {/* Smart Suggestions Section */}
          {suggestedStudents.length > 0 && (
            <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-2.5">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Gợi ý tự động: Sinh viên các lớp khác đang vắng môn này ({suggestedStudents.length} SV)</span>
              </div>
              <p className="text-xs text-amber-700 font-medium">
                Hệ thống phát hiện các sinh viên lớp khác có buổi vắng chưa học bù. Bạn có thể nhấn để thêm nhanh vào danh sách buổi học hôm nay:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {suggestedStudents.map(({ student, absenceRecord }) => (
                  <div
                    key={student.id}
                    className="p-3 bg-white rounded-xl border border-amber-200 shadow-2xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-slate-900 truncate">{student.fullName}</span>
                        <span className="font-mono text-[10px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                          {student.studentCode}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        Lớp gốc: <strong className="text-slate-700">{student.className}</strong> • Vắng: {absenceRecord.date} ({absenceRecord.reason || 'Nghỉ'})
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAddSingleSuggested(student, absenceRecord)}
                      className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg transition shrink-0 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm bù</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Regular Manual Class & Search Selector */}
          <div className="space-y-3">
            <div className="font-bold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Building className="w-4 h-4 text-indigo-600" />
              <span>Chọn sinh viên từ danh sách lớp khác</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Select Source Class */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Chọn Lớp gốc của sinh viên:
                </label>
                <select
                  value={selectedSourceClassId}
                  onChange={(e) => {
                    setSelectedSourceClassId(e.target.value);
                    setSelectedStudentIds([]);
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                >
                  {otherClasses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.majorName || 'Khoa'}) - {c.studentCount} SV
                    </option>
                  ))}
                </select>
              </div>

              {/* Search in Class */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tìm nhanh theo tên hoặc mã SV:
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Nhập tên hoặc mã SV..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Students List in Source Class */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Danh sách sinh viên ({classStudents.length} SV)</span>
                <span className="text-indigo-600">Đã chọn: {selectedStudentIds.length} SV</span>
              </div>

              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 p-1">
                {classStudents.length > 0 ? (
                  classStudents.map(st => {
                    const isSelected = selectedStudentIds.includes(st.id);
                    return (
                      <label
                        key={st.id}
                        className={`p-2.5 flex items-center justify-between gap-3 rounded-xl cursor-pointer transition ${
                          isSelected ? 'bg-indigo-50/80 font-bold' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleStudentSelection(st.id)}
                            className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
                          />
                          <div>
                            <span className="text-xs text-slate-900 font-bold">{st.fullName}</span>
                            <span className="ml-2 font-mono text-[11px] text-slate-500">({st.studentCode})</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md">
                            {st.team || 'Tổ 1'}
                          </span>
                          <span className="text-[11px] text-slate-500">{st.className}</span>
                        </div>
                      </label>
                    );
                  })
                ) : (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Không có sinh viên nào phù hợp với tìm kiếm trong lớp này.
                  </div>
                )}
              </div>
            </div>

            {/* Custom Notes */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Ghi chú học bù (Lý do / Số tiết):
              </label>
              <input
                type="text"
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="VD: Học bù bài TH 1 do nghỉ ốm đợt trước..."
                className="w-full p-2.5 bg-white border border-slate-300 rounded-xl text-xs"
              />
            </div>

          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-600">
            Dữ liệu học bù sẽ được <strong>đồng bộ tự động</strong> vào Sổ điểm và Hồ sơ sinh viên.
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={selectedStudentIds.length === 0}
              onClick={handleConfirmAddSelected}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition shadow-md ${
                selectedStudentIds.length > 0
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Thêm {selectedStudentIds.length > 0 ? `${selectedStudentIds.length} SV` : ''} vào buổi học</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
