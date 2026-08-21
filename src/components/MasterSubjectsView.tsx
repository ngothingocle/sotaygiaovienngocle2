import React, { useState } from 'react';
import {
  BookOpen,
  Plus,
  Trash2,
  Edit,
  Clock,
  Layers,
  Award,
  Search,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Copy,
  ChevronDown,
  ChevronUp,
  X,
  ListOrdered,
  Building,
  ArrowRight
} from 'lucide-react';
import { MasterSubject, Major, ClassGroup, Subject, Lesson, GradeWeightConfig, SubjectType } from '../types';
import { getDefaultGradeConfigs } from '../utils/calculations';

interface MasterSubjectsViewProps {
  masterSubjects: MasterSubject[];
  majors?: Major[];
  classes: ClassGroup[];
  existingSubjects: Subject[];
  onSaveMasterSubjects: (subjects: MasterSubject[]) => void;
  onImportToClass: (newSubject: Subject) => void;
}

export const MasterSubjectsView: React.FC<MasterSubjectsViewProps> = ({
  masterSubjects,
  majors = [],
  classes,
  existingSubjects,
  onSaveMasterSubjects,
  onImportToClass
}) => {
  const [selectedMajorFilter, setSelectedMajorFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Quick Apply to Class Modal state
  const [applyModalMaster, setApplyModalMaster] = useState<MasterSubject | null>(null);
  const [targetApplyClassId, setTargetApplyClassId] = useState<string>(classes[0]?.id || '');

  // Edit / Create Master Subject Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMasterId, setEditingMasterId] = useState<string | null>(null);
  
  // Form fields
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formMajorId, setFormMajorId] = useState<string>('major-chung');
  const [formCredits, setFormCredits] = useState<number>(2);
  const [formType, setFormType] = useState<SubjectType>('Kết hợp (LT + TH)');
  const [formTheoryPeriods, setFormTheoryPeriods] = useState<number>(30);
  const [formPracticeLessons, setFormPracticeLessons] = useState<number>(3);
  const [formMaxAbsence, setFormMaxAbsence] = useState<number>(6);
  const [formLessons, setFormLessons] = useState<Lesson[]>([]);
  const [formGradeConfigs, setFormGradeConfigs] = useState<GradeWeightConfig[]>([]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const filteredMasters = masterSubjects.filter(ms => {
    const matchSearch =
      ms.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ms.code && ms.code.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (ms.majorName && ms.majorName.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchMajor =
      selectedMajorFilter === 'all' ||
      ms.majorId === selectedMajorFilter ||
      (selectedMajorFilter === 'major-chung' && (!ms.majorId || ms.majorId === 'major-chung'));

    return matchSearch && matchMajor;
  });

  // Open modal for new master subject
  const handleOpenCreate = () => {
    setEditingMasterId(null);
    setFormName('');
    setFormCode('');
    setFormMajorId(selectedMajorFilter !== 'all' ? selectedMajorFilter : 'major-chung');
    setFormCredits(2);
    setFormType('Kết hợp (LT + TH)');
    setFormTheoryPeriods(30);
    setFormPracticeLessons(3);
    setFormMaxAbsence(6);

    const defaultLessons: Lesson[] = [
      { id: `les-${Date.now()}-1`, lessonNumber: 1, name: 'Bài LT 1: Lý thuyết đại cương môn học', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
      { id: `les-${Date.now()}-2`, lessonNumber: 2, name: 'Bài LT 2: Quy trình & Kỹ thuật chuyên sâu', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
      { id: `les-${Date.now()}-3`, lessonNumber: 1, name: 'Bài TH 1: Rèn luyện kỹ năng lâm sàng (Tổ 1)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 1' },
      { id: `les-${Date.now()}-4`, lessonNumber: 1, name: 'Bài TH 1: Rèn luyện kỹ năng lâm sàng (Tổ 2)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 2' }
    ];
    setFormLessons(defaultLessons);
    setFormGradeConfigs(getDefaultGradeConfigs(2, 'Kết hợp (LT + TH)'));
    setIsModalOpen(true);
  };

  // Open modal for editing master subject
  const handleOpenEdit = (master: MasterSubject) => {
    setEditingMasterId(master.id);
    setFormName(master.name);
    setFormCode(master.code || '');
    setFormMajorId(master.majorId || 'major-chung');
    setFormCredits(master.credits);
    setFormType(master.type);
    setFormTheoryPeriods(master.totalTheoryPeriods);
    setFormPracticeLessons(master.totalPracticeLessons);
    setFormMaxAbsence(master.maxAllowedAbsencePeriods);
    setFormLessons([...(master.lessons || [])]);
    setFormGradeConfigs([...(master.gradeConfigs || getDefaultGradeConfigs(master.credits, master.type))]);
    setIsModalOpen(true);
  };

  // Clone / Duplicate master subject
  const handleCloneMaster = (master: MasterSubject) => {
    const timestamp = Date.now();
    const cloned: MasterSubject = {
      ...master,
      id: `ms-${timestamp}`,
      name: `${master.name} (Bản sao)`,
      code: master.code ? `${master.code}-COPY` : undefined,
      lessons: (master.lessons || []).map((l, i) => ({
        ...l,
        id: `les-${timestamp}-${i + 1}`
      })),
      gradeConfigs: (master.gradeConfigs || []).map((g, i) => ({
        ...g,
        id: `gc-${timestamp}-${i + 1}`
      }))
    };

    onSaveMasterSubjects([...masterSubjects, cloned]);
    showToast(`Đã nhân bản môn "${master.name}" thành công!`);
  };

  // Delete master subject
  const handleDeleteMaster = (masterId: string, masterName: string) => {
    if (confirm(`Bạn có chắc chắn muốn xóa môn học chuẩn "${masterName}" khỏi Ngân hàng môn học?`)) {
      const updated = masterSubjects.filter(m => m.id !== masterId);
      onSaveMasterSubjects(updated);
      showToast(`Đã xóa môn "${masterName}" khỏi Ngân hàng.`);
    }
  };

  // Recalculate helper
  const recalculateTotals = (lessons: Lesson[]) => {
    const theoryLessons = lessons.filter(l => l.type === 'Lý thuyết');
    const theoryPeriods = theoryLessons.reduce((sum, l) => sum + (l.periods || 4), 0);
    const thTeam1Count = lessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 1').length;
    const thTeam2Count = lessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 2').length;
    const thAllCount = lessons.filter(l => l.type === 'Thực hành' && (!l.teamAssignment || l.teamAssignment === 'Cả lớp')).length;
    const practiceCount = Math.max(thTeam1Count, thTeam2Count) + thAllCount;
    return {
      theoryPeriods: theoryPeriods > 0 ? theoryPeriods : 30,
      practiceCount: practiceCount > 0 ? practiceCount : 0
    };
  };

  // Credit change logic in modal
  const handleCreditChange = (newCredits: number) => {
    setFormCredits(newCredits);
    setFormGradeConfigs(getDefaultGradeConfigs(newCredits, formType));
    if (newCredits === 1) {
      setFormTheoryPeriods(15);
      setFormMaxAbsence(3);
    } else if (newCredits === 2) {
      setFormTheoryPeriods(30);
      setFormMaxAbsence(6);
    } else if (newCredits === 2.5) {
      setFormTheoryPeriods(30);
      setFormPracticeLessons(3);
      setFormMaxAbsence(6);
    } else if (newCredits === 3.5) {
      setFormTheoryPeriods(45);
      setFormPracticeLessons(4);
      setFormMaxAbsence(9);
    }
  };

  // Add lesson in modal
  const handleAddLessonInModal = (lessonType: 'Lý thuyết' | 'Thực hành', teamAssignment: 'Cả lớp' | 'Tổ 1' | 'Tổ 2' = 'Cả lớp') => {
    const sameTypeCount = formLessons.filter(l => l.type === lessonType && l.teamAssignment === teamAssignment).length;
    const nextNum = sameTypeCount + 1;
    const newLesson: Lesson = {
      id: `les-${Date.now()}-${formLessons.length + 1}`,
      lessonNumber: nextNum,
      name: lessonType === 'Thực hành'
        ? `Bài TH ${nextNum} (${teamAssignment}): Rèn luyện kỹ năng thực hành`
        : `Bài LT ${nextNum}: Nội dung lý thuyết bài học`,
      type: lessonType,
      periods: 4,
      teamAssignment
    };
    setFormLessons([...formLessons, newLesson]);
  };

  const handleAddBothTeamsInModal = () => {
    const thTeam1Count = formLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 1').length;
    const thTeam2Count = formLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 2').length;
    const nextNum = Math.max(thTeam1Count, thTeam2Count) + 1;

    const lessonT1: Lesson = {
      id: `les-${Date.now()}-t1-${formLessons.length + 1}`,
      lessonNumber: nextNum,
      name: `Bài TH ${nextNum}: Rèn luyện kỹ năng lâm sàng (Tổ 1)`,
      type: 'Thực hành',
      periods: 4,
      teamAssignment: 'Tổ 1'
    };

    const lessonT2: Lesson = {
      id: `les-${Date.now()}-t2-${formLessons.length + 2}`,
      lessonNumber: nextNum,
      name: `Bài TH ${nextNum}: Rèn luyện kỹ năng lâm sàng (Tổ 2)`,
      type: 'Thực hành',
      periods: 4,
      teamAssignment: 'Tổ 2'
    };

    setFormLessons([...formLessons, lessonT1, lessonT2]);
  };

  // Submit modal
  const handleSaveModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const majorObj = majors.find(m => m.id === formMajorId);
    const majorName = formMajorId === 'major-chung' ? 'Môn học chung' : (majorObj?.name || 'Môn học chung');
    const totals = recalculateTotals(formLessons);

    if (editingMasterId) {
      // Edit
      const updated = masterSubjects.map(m => {
        if (m.id === editingMasterId) {
          return {
            ...m,
            name: formName.trim(),
            code: formCode.trim() || undefined,
            majorId: formMajorId,
            majorName,
            credits: formCredits,
            type: formType,
            totalTheoryPeriods: totals.theoryPeriods,
            totalPracticeLessons: totals.practiceCount,
            maxAllowedAbsencePeriods: formMaxAbsence,
            lessons: formLessons,
            gradeConfigs: formGradeConfigs
          };
        }
        return m;
      });
      onSaveMasterSubjects(updated);
      showToast(`Đã cập nhật môn chuẩn "${formName}"!`);
    } else {
      // Create new
      const newMaster: MasterSubject = {
        id: `ms-${Date.now()}`,
        name: formName.trim(),
        code: formCode.trim() || undefined,
        majorId: formMajorId,
        majorName,
        credits: formCredits,
        type: formType,
        totalTheoryPeriods: totals.theoryPeriods,
        totalPracticeLessons: totals.practiceCount,
        maxAllowedAbsencePeriods: formMaxAbsence,
        lessons: formLessons,
        gradeConfigs: formGradeConfigs
      };
      onSaveMasterSubjects([...masterSubjects, newMaster]);
      showToast(`Đã thêm môn chuẩn mới "${formName}" vào Ngân hàng!`);
    }

    setIsModalOpen(false);
  };

  // Quick apply master subject to class
  const handleConfirmApplyToClass = () => {
    if (!applyModalMaster) return;
    const targetClass = classes.find(c => c.id === targetApplyClassId);
    if (!targetClass) return;

    const timestamp = Date.now();
    const randomSuffix = Math.floor(Math.random() * 10000);

    const newSubject: Subject = {
      id: `sub-${timestamp}-${randomSuffix}`,
      classId: targetClass.id,
      name: applyModalMaster.name,
      code: applyModalMaster.code,
      credits: applyModalMaster.credits,
      type: applyModalMaster.type,
      totalTheoryPeriods: applyModalMaster.totalTheoryPeriods,
      totalPracticeLessons: applyModalMaster.totalPracticeLessons,
      maxAllowedAbsencePeriods: applyModalMaster.maxAllowedAbsencePeriods,
      lessons: (applyModalMaster.lessons || []).map((l, i) => ({
        ...l,
        id: `les-${timestamp}-${randomSuffix}-${i + 1}`
      })),
      gradeConfigs: (applyModalMaster.gradeConfigs || []).map((g, i) => ({
        ...g,
        id: `gc-${timestamp}-${randomSuffix}-${i + 1}`
      }))
    };

    onImportToClass(newSubject);
    setApplyModalMaster(null);
    showToast(`Đã nạp môn "${applyModalMaster.name}" vào lớp "${targetClass.name}"!`);
  };

  return (
    <div className="space-y-6">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Hero Header & Action */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-2 z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-xl text-xs font-extrabold tracking-wide uppercase border border-indigo-500/30 backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ngân hàng Môn học Thiết lập sẵn theo Ngành</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Khung Chương Trình & Môn Học Chuẩn
          </h2>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Giáo viên có thể thêm, bớt, hiệu chỉnh môn học chuẩn và cấu hình bài giảng sẵn cho từng ngành đào tạo. Khi tạo môn cho lớp mới, chỉ cần tìm tên và nạp trực tiếp chỉ với 1 cú click!
          </p>
        </div>

        <div className="z-10 shrink-0">
          <button
            onClick={handleOpenCreate}
            className="px-5 py-3 bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-extrabold text-xs sm:text-sm rounded-2xl shadow-lg transition flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            <span>Thêm Môn học chuẩn mới</span>
          </button>
        </div>
      </div>

      {/* Major Filter Tabs & Search */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-4">
        
        {/* Search & Stats */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm tên môn học, mã môn học chuẩn..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="text-xs text-slate-500 font-bold self-end sm:self-center">
            Tổng cộng: <span className="text-indigo-600 font-extrabold">{filteredMasters.length} môn học</span> trong danh mục
          </div>
        </div>

        {/* Major Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedMajorFilter('all')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
              selectedMajorFilter === 'all'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Tất cả ngành ({masterSubjects.length})
          </button>

          {majors.map(m => {
            const count = masterSubjects.filter(ms => ms.majorId === m.id).length;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMajorFilter(m.id)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition flex items-center gap-1.5 ${
                  selectedMajorFilter === m.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{m.name}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${selectedMajorFilter === m.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'}`}>
                  {count}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSelectedMajorFilter('major-chung')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
              selectedMajorFilter === 'major-chung'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Môn học chung ({masterSubjects.filter(ms => ms.majorId === 'major-chung' || !ms.majorId).length})
          </button>
        </div>

      </div>

      {/* Grid of Master Subjects */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredMasters.map(master => {
          const isExpanded = expandedId === master.id;
          const lessonCount = master.lessons?.length || 0;
          const gradeCount = master.gradeConfigs?.length || 0;

          return (
            <div
              key={master.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
            >
              <div className="p-5 space-y-3">
                
                {/* Header badges */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-800 text-[11px] font-extrabold rounded-lg">
                        {master.majorName || 'Môn chung'}
                      </span>
                      {master.code && (
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-mono text-[11px] font-bold rounded-lg">
                          {master.code}
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 bg-orange-100 text-orange-800 text-[11px] font-extrabold rounded-lg">
                        {master.credits} Tín chỉ
                      </span>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded-lg">
                        {master.type}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-base sm:text-lg text-slate-900 pt-1">
                      {master.name}
                    </h3>
                  </div>

                  <button
                    onClick={() => setApplyModalMaster(master)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 shrink-0"
                    title="Nạp môn này vào một lớp cụ thể"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nạp vào Lớp</span>
                  </button>
                </div>

                {/* Specs breakdown */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Lý thuyết</span>
                    <span className="font-extrabold text-slate-800">{master.totalTheoryPeriods || 0} tiết</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Thực hành</span>
                    <span className="font-extrabold text-slate-800">{master.totalPracticeLessons || 0} bài</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Vắng tối đa</span>
                    <span className="font-extrabold text-red-600">{master.maxAllowedAbsencePeriods || 0} tiết</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                  <span>Sẵn có: <strong className="text-indigo-700">{lessonCount} bài giảng</strong> • <strong className="text-slate-800">{gradeCount} cột điểm</strong></span>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : master.id)}
                    className="text-indigo-600 font-bold hover:underline flex items-center gap-1"
                  >
                    <span>{isExpanded ? 'Thu gọn bài giảng' : 'Xem danh sách bài'}</span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Expanded Lessons list */}
                {isExpanded && (
                  <div className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                    <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                      {master.lessons?.map((l, idx) => (
                        <div
                          key={l.id || idx}
                          className="p-2 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between gap-2"
                        >
                          <span className="truncate font-medium text-slate-800">
                            <strong className={`font-bold mr-1 ${l.type === 'Lý thuyết' ? 'text-blue-700' : 'text-emerald-700'}`}>
                              [{l.type === 'Lý thuyết' ? 'LT' : 'TH'}]
                            </strong>
                            {l.name}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500 shrink-0">
                            {l.teamAssignment || 'Cả lớp'} • {l.periods}t
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>

              {/* Action Toolbar */}
              <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1 text-slate-500">
                  <BookOpen className="w-4 h-4 text-slate-400" />
                  <span>Khung môn chuẩn</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCloneMaster(master)}
                    className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-slate-200 rounded-lg transition"
                    title="Nhân bản môn này"
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenEdit(master)}
                    className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-lg transition flex items-center gap-1"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Sửa</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteMaster(master.id, master.name)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Xóa môn chuẩn"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {/* Quick Apply to Class Modal */}
      {applyModalMaster && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900">
                Nạp môn học vào Lớp
              </h3>
              <button onClick={() => setApplyModalMaster(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100 text-xs space-y-1">
              <span className="text-indigo-900 font-bold block">Môn chuẩn đang chọn:</span>
              <p className="font-extrabold text-indigo-950 text-sm">{applyModalMaster.name} ({applyModalMaster.credits} TC)</p>
              <p className="text-indigo-700">Gồm {applyModalMaster.lessons?.length || 0} bài học và {applyModalMaster.gradeConfigs?.length || 0} cột điểm thiết lập sẵn.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Chọn Lớp cần nạp môn học:
              </label>
              <select
                value={targetApplyClassId}
                onChange={(e) => setTargetApplyClassId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500"
              >
                {classes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.majorName || 'Khoa'})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApplyModalMaster(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmApplyToClass}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Xác nhận Nạp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Master Subject Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
            
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-indigo-700 to-purple-700 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-white">
                    {editingMasterId ? 'Chỉnh sửa Môn học chuẩn' : 'Thêm Môn học chuẩn mới vào Ngân hàng'}
                  </h3>
                  <p className="text-xs text-indigo-100">
                    Cấu hình khung bài giảng và cột điểm chuẩn theo quy định ngành
                  </p>
                </div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-white/80 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveModalSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tên môn học chuẩn *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="VD: Dược lý học, Chăm sóc người bệnh..."
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mã môn học
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="VD: DL201"
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ngành đào tạo
                  </label>
                  <select
                    value={formMajorId}
                    onChange={(e) => setFormMajorId(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="major-chung">Môn học chung (Tất cả ngành)</option>
                    {majors.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Số tín chỉ
                  </label>
                  <select
                    value={formCredits}
                    onChange={(e) => handleCreditChange(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-orange-700 focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={1}>1.0 Tín chỉ</option>
                    <option value={1.5}>1.5 Tín chỉ</option>
                    <option value={2}>2.0 Tín chỉ</option>
                    <option value={2.5}>2.5 Tín chỉ</option>
                    <option value={3}>3.0 Tín chỉ</option>
                    <option value={3.5}>3.5 Tín chỉ</option>
                    <option value={4}>4.0 Tín chỉ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Hình thức môn học
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as SubjectType)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Lý thuyết">Chỉ Lý thuyết</option>
                    <option value="Thực hành">Chỉ Thực hành</option>
                    <option value="Kết hợp (LT + TH)">Kết hợp (LT + TH)</option>
                  </select>
                </div>
              </div>

              {/* Lessons Builder for Master Subject */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Danh sách bài giảng thiết lập sẵn ({formLessons.length} bài):
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Khi đưa vào lớp, các bài giảng này sẽ tự động được sinh cho lớp đó.
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAddLessonInModal('Lý thuyết', 'Cả lớp')}
                      className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] rounded-lg border border-blue-200 transition"
                    >
                      + Bài Lý thuyết
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddLessonInModal('Thực hành', 'Tổ 1')}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] rounded-lg border border-emerald-200 transition"
                    >
                      + TH Tổ 1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddLessonInModal('Thực hành', 'Tổ 2')}
                      className="px-2.5 py-1 bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold text-[11px] rounded-lg border border-teal-200 transition"
                    >
                      + TH Tổ 2
                    </button>
                    <button
                      type="button"
                      onClick={handleAddBothTeamsInModal}
                      className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-[11px] rounded-lg border border-purple-200 transition"
                    >
                      + Cả 2 Tổ
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {formLessons.map((l, idx) => (
                    <div
                      key={l.id || idx}
                      className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs"
                    >
                      <span className="w-5 text-center font-bold text-slate-400">{idx + 1}</span>
                      <select
                        value={l.type}
                        onChange={(e) => {
                          const updated = [...formLessons];
                          updated[idx].type = e.target.value as any;
                          setFormLessons(updated);
                        }}
                        className={`p-1 rounded font-bold text-[11px] ${l.type === 'Lý thuyết' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}
                      >
                        <option value="Lý thuyết">LT</option>
                        <option value="Thực hành">TH</option>
                      </select>

                      <input
                        type="text"
                        value={l.name}
                        onChange={(e) => {
                          const updated = [...formLessons];
                          updated[idx].name = e.target.value;
                          setFormLessons(updated);
                        }}
                        className="flex-1 p-1 bg-white border border-slate-300 rounded font-semibold text-slate-800"
                        placeholder="Tên bài giảng"
                      />

                      <select
                        value={l.teamAssignment || 'Cả lớp'}
                        onChange={(e) => {
                          const updated = [...formLessons];
                          updated[idx].teamAssignment = e.target.value as any;
                          setFormLessons(updated);
                        }}
                        className="p-1 bg-white border border-slate-300 rounded text-slate-700 font-medium"
                      >
                        <option value="Cả lớp">Cả lớp</option>
                        <option value="Tổ 1">Tổ 1</option>
                        <option value="Tổ 2">Tổ 2</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => setFormLessons(formLessons.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Grade Configs */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 block">
                    Cấu hình cột điểm kiểm tra mẫu ({formGradeConfigs.length} cột):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFormGradeConfigs([
                        ...formGradeConfigs,
                        { id: `gc_${Date.now()}`, name: `Bài KT ${formGradeConfigs.length + 1}`, weight: 1, type: 'Lý thuyết' }
                      ]);
                    }}
                    className="px-2 py-1 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-[11px] rounded-lg border border-orange-200"
                  >
                    + Thêm cột điểm
                  </button>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {formGradeConfigs.map((cfg, i) => (
                    <div key={cfg.id || i} className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs">
                      <span className="w-5 text-center font-bold text-slate-400">{i + 1}</span>
                      <input
                        type="text"
                        value={cfg.name}
                        onChange={(e) => {
                          const updated = [...formGradeConfigs];
                          updated[i].name = e.target.value;
                          setFormGradeConfigs(updated);
                        }}
                        className="flex-1 p-1 bg-white border border-slate-300 rounded font-semibold text-slate-800"
                        placeholder="Tên bài kiểm tra"
                      />
                      <select
                        value={cfg.weight}
                        onChange={(e) => {
                          const updated = [...formGradeConfigs];
                          updated[i].weight = Number(e.target.value);
                          setFormGradeConfigs(updated);
                        }}
                        className="p-1 bg-white border border-slate-300 rounded font-bold text-orange-700"
                      >
                        <option value={1}>HS 1</option>
                        <option value={2}>HS 2</option>
                        <option value={3}>HS 3</option>
                      </select>
                      {formGradeConfigs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setFormGradeConfigs(formGradeConfigs.filter((_, idx) => idx !== i))}
                          className="p-1 text-slate-400 hover:text-red-600 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="pt-4 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-extrabold text-xs rounded-xl shadow-md"
                >
                  {editingMasterId ? 'Lưu cập nhật' : 'Tạo Môn chuẩn'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
