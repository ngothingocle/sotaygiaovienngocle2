import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  BookOpen,
  Plus,
  CheckCircle2,
  Sparkles,
  Layers,
  Clock,
  Award,
  ChevronDown,
  ChevronUp,
  AlertCircle
} from 'lucide-react';
import { MasterSubject, Subject, ClassGroup, Major, Lesson, GradeWeightConfig } from '../types';

interface ImportMasterSubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetClass: ClassGroup;
  existingClassSubjects: Subject[];
  masterSubjects: MasterSubject[];
  majors?: Major[];
  onImportSubjects: (newSubjects: Subject[]) => void;
}

export const ImportMasterSubjectModal: React.FC<ImportMasterSubjectModalProps> = ({
  isOpen,
  onClose,
  targetClass,
  existingClassSubjects,
  masterSubjects,
  majors = [],
  onImportSubjects
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMajorFilter, setSelectedMajorFilter] = useState<string>('all');
  const [selectedMasterIds, setSelectedMasterIds] = useState<string[]>([]);
  const [expandedSubjectId, setExpandedSubjectId] = useState<string | null>(null);
  const [onlyShowNotAdded, setOnlyShowNotAdded] = useState(false);

  // Set default major filter based on target class's major if possible
  React.useEffect(() => {
    if (isOpen && targetClass?.majorId) {
      setSelectedMajorFilter(targetClass.majorId);
      setSelectedMasterIds([]);
      setSearchTerm('');
    }
  }, [isOpen, targetClass]);

  // Check if a master subject is already in the class
  const isAlreadyInClass = (master: MasterSubject) => {
    return existingClassSubjects.some(
      s => s.name.trim().toLowerCase() === master.name.trim().toLowerCase() ||
           (master.code && s.code && s.code.trim().toLowerCase() === master.code.trim().toLowerCase())
    );
  };

  const filteredMasterSubjects = useMemo(() => {
    return masterSubjects.filter(ms => {
      const matchesSearch = 
        ms.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (ms.code && ms.code.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (ms.majorName && ms.majorName.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesMajor = 
        selectedMajorFilter === 'all' || 
        ms.majorId === selectedMajorFilter || 
        ms.majorId === 'major-chung' ||
        (ms.majorName && ms.majorName.includes('chung'));

      const alreadyIn = isAlreadyInClass(ms);
      if (onlyShowNotAdded && alreadyIn) return false;

      return matchesSearch && matchesMajor;
    });
  }, [masterSubjects, searchTerm, selectedMajorFilter, onlyShowNotAdded, existingClassSubjects]);

  if (!isOpen) return null;

  const toggleSelectMaster = (id: string) => {
    if (selectedMasterIds.includes(id)) {
      setSelectedMasterIds(selectedMasterIds.filter(item => item !== id));
    } else {
      setSelectedMasterIds([...selectedMasterIds, id]);
    }
  };

  const handleSelectAllFiltered = () => {
    const availableIds = filteredMasterSubjects.map(m => m.id);
    const allSelected = availableIds.every(id => selectedMasterIds.includes(id));
    if (allSelected) {
      setSelectedMasterIds(selectedMasterIds.filter(id => !availableIds.includes(id)));
    } else {
      const union = Array.from(new Set([...selectedMasterIds, ...availableIds]));
      setSelectedMasterIds(union);
    }
  };

  // Convert MasterSubject to class Subject
  const convertMasterToClassSubject = (master: MasterSubject): Subject => {
    const timestamp = Date.now();
    const randomSuffix = Math.floor(Math.random() * 10000);

    // Deep clone lessons with unique ids
    const clonedLessons: Lesson[] = (master.lessons || []).map((l, idx) => ({
      ...l,
      id: `les-${timestamp}-${randomSuffix}-${idx + 1}`
    }));

    // Deep clone grade configs with unique ids
    const clonedGradeConfigs: GradeWeightConfig[] = (master.gradeConfigs || []).map((g, idx) => ({
      ...g,
      id: `gc-${timestamp}-${randomSuffix}-${idx + 1}`
    }));

    return {
      id: `sub-${timestamp}-${randomSuffix}`,
      classId: targetClass.id,
      name: master.name,
      code: master.code,
      credits: master.credits,
      type: master.type,
      totalTheoryPeriods: master.totalTheoryPeriods,
      totalPracticeLessons: master.totalPracticeLessons,
      maxAllowedAbsencePeriods: master.maxAllowedAbsencePeriods,
      lessons: clonedLessons,
      gradeConfigs: clonedGradeConfigs
    };
  };

  // Import single master subject
  const handleImportSingle = (master: MasterSubject) => {
    const newSubject = convertMasterToClassSubject(master);
    onImportSubjects([newSubject]);
    onClose();
  };

  // Import batch selected master subjects
  const handleImportSelected = () => {
    const selectedMasters = masterSubjects.filter(m => selectedMasterIds.includes(m.id));
    if (selectedMasters.length === 0) return;

    const newSubjects = selectedMasters.map(m => convertMasterToClassSubject(m));
    onImportSubjects(newSubjects);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-red-600 via-orange-600 to-amber-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg sm:text-xl text-white tracking-tight">
                Tìm & Nạp Môn từ Ngân hàng Ngành
              </h3>
              <p className="text-xs text-orange-100 font-medium">
                Đưa môn học thiết lập sẵn vào lớp: <strong className="text-white bg-white/20 px-2 py-0.5 rounded-lg ml-1">{targetClass.name}</strong> ({targetClass.majorName || 'Chung'})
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

        {/* Filter & Search Bar */}
        <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 space-y-3 shrink-0">
          <div className="flex flex-col sm:flex-row gap-3">
            
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm nhanh tên môn học, mã môn học (VD: Giải phẫu, Sinh lý, Tiêm truyền...)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-2xl text-xs sm:text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-orange-500 shadow-2xs"
                autoFocus
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  Xóa
                </button>
              )}
            </div>

            {/* Major Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => setSelectedMajorFilter('all')}
                className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  selectedMajorFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                Tất cả ngành
              </button>
              
              {majors.map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMajorFilter(m.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                    selectedMajorFilter === m.id
                      ? 'bg-orange-600 text-white shadow-2xs'
                      : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  <span>{m.name}</span>
                  {targetClass.majorId === m.id && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  )}
                </button>
              ))}
            </div>

          </div>

          {/* Quick Options */}
          <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer select-none font-medium">
                <input
                  type="checkbox"
                  checked={onlyShowNotAdded}
                  onChange={(e) => setOnlyShowNotAdded(e.target.checked)}
                  className="rounded text-orange-600 focus:ring-orange-500 w-4 h-4"
                />
                <span>Chỉ hiện các môn chưa có trong lớp {targetClass.name}</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllFiltered}
                className="text-xs font-bold text-orange-600 hover:text-orange-800"
              >
                {filteredMasterSubjects.length > 0 && filteredMasterSubjects.every(m => selectedMasterIds.includes(m.id))
                  ? 'Bỏ chọn tất cả'
                  : 'Chọn tất cả kết quả'}
              </button>
              <span className="text-slate-300">|</span>
              <span className="font-bold text-slate-800">{filteredMasterSubjects.length} môn học khả dụng</span>
            </div>
          </div>
        </div>

        {/* Master Subjects List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
          {filteredMasterSubjects.length > 0 ? (
            filteredMasterSubjects.map(master => {
              const inClass = isAlreadyInClass(master);
              const isSelected = selectedMasterIds.includes(master.id);
              const isExpanded = expandedSubjectId === master.id;
              const lessonCount = master.lessons?.length || 0;
              const gradeCount = master.gradeConfigs?.length || 0;

              return (
                <div
                  key={master.id}
                  className={`rounded-2xl border transition-all duration-200 ${
                    isSelected
                      ? 'border-orange-500 bg-orange-50/40 shadow-sm'
                      : inClass
                      ? 'border-slate-200 bg-slate-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                  }`}
                >
                  <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    
                    {/* Left: Checkbox + Subject Info */}
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="pt-0.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectMaster(master.id)}
                          className="w-5 h-5 rounded-md text-orange-600 focus:ring-orange-500 cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-sm sm:text-base text-slate-900 truncate">
                            {master.name}
                          </h4>
                          
                          {master.code && (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-mono text-[11px] font-bold rounded-md">
                              {master.code}
                            </span>
                          )}

                          <span className="px-2 py-0.5 bg-orange-100 text-orange-800 text-[11px] font-extrabold rounded-md">
                            {master.credits} Tín chỉ
                          </span>

                          <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded-md">
                            {master.type}
                          </span>

                          {inClass ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-extrabold rounded-md">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Đã có trong lớp
                            </span>
                          ) : null}
                        </div>

                        {/* Metadata Details */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 font-medium pt-0.5">
                          <span>Ngành: <strong className="text-slate-700">{master.majorName || 'Môn chung'}</strong></span>
                          <span>•</span>
                          <span>Lý thuyết: <strong className="text-slate-700">{master.totalTheoryPeriods || 0} tiết</strong></span>
                          <span>•</span>
                          <span>Thực hành: <strong className="text-slate-700">{master.totalPracticeLessons || 0} bài</strong></span>
                          <span>•</span>
                          <span>Vắng tối đa: <strong className="text-red-700">{master.maxAllowedAbsencePeriods || 0} tiết</strong></span>
                          <span>•</span>
                          <span className="text-orange-700 font-bold">{lessonCount} bài học & {gradeCount} cột điểm chuẩn</span>
                        </div>
                      </div>
                    </div>

                    {/* Right Action Buttons */}
                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedSubjectId(isExpanded ? null : master.id)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition flex items-center gap-1"
                      >
                        <span>{isExpanded ? 'Thu gọn' : 'Xem chi tiết'}</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleImportSingle(master)}
                        className="px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Đưa vào lớp này</span>
                      </button>
                    </div>

                  </div>

                  {/* Expanded Lesson & Grade configs preview */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-2 border-t border-slate-100 bg-slate-50/50 rounded-b-2xl space-y-3 text-xs">
                      <div>
                        <span className="font-bold text-slate-800 block mb-1.5">
                          Danh sách bài giảng thiết lập sẵn ({master.lessons?.length || 0} bài):
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                          {master.lessons?.map((l, idx) => (
                            <div
                              key={l.id || idx}
                              className="p-2 bg-white rounded-lg border border-slate-200 flex items-center justify-between gap-2"
                            >
                              <span className="truncate font-medium text-slate-800">
                                <strong className={`font-bold mr-1 ${l.type === 'Lý thuyết' ? 'text-blue-700' : 'text-emerald-700'}`}>
                                  [{l.type === 'Lý thuyết' ? 'LT' : 'TH'}]
                                </strong>
                                {l.name}
                              </span>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded shrink-0">
                                {l.teamAssignment || 'Cả lớp'} • {l.periods}t
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                        <span className="font-bold text-slate-700">Cột điểm mẫu:</span>
                        {master.gradeConfigs?.map(gc => (
                          <span key={gc.id} className="px-2 py-0.5 bg-white border border-slate-200 rounded-md font-medium text-slate-800">
                            {gc.name} (HS {gc.weight})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              );
            })
          ) : (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-700">
                Không tìm thấy môn học nào phù hợp với bộ lọc hiện tại.
              </p>
              <p className="text-xs text-slate-500">
                Bạn có thể thử tìm kiếm với từ khóa khác hoặc chuyển sang tab "Tất cả ngành".
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer with Batch Actions */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 font-medium">
            {selectedMasterIds.length > 0 ? (
              <span>Đang chọn <strong className="text-orange-700 font-bold">{selectedMasterIds.length}</strong> môn học từ Ngân hàng ngành</span>
            ) : (
              <span>Tick chọn các môn để nạp nhiều môn cùng một lúc</span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition"
            >
              Đóng
            </button>

            <button
              type="button"
              disabled={selectedMasterIds.length === 0}
              onClick={handleImportSelected}
              className={`px-5 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 transition shadow-md ${
                selectedMasterIds.length > 0
                  ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white hover:from-red-700 hover:to-orange-700'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Nạp {selectedMasterIds.length > 0 ? `${selectedMasterIds.length} môn đã chọn` : 'môn đã chọn'} vào {targetClass.name}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
