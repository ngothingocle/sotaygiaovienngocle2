import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Edit, 
  Clock, 
  Layers, 
  Sliders, 
  Award, 
  CheckCircle2, 
  AlertTriangle, 
  Save, 
  X,
  FileText,
  ListOrdered,
  Sparkles,
  Users,
  Search,
  Check,
  ArrowRight,
  Info,
  DownloadCloud,
  Library
} from 'lucide-react';
import { Subject, MasterSubject, ClassGroup, Major, Lesson, GradeWeightConfig, SubjectType } from '../types';
import { getDefaultGradeConfigs } from '../utils/calculations';
import { ImportMasterSubjectModal } from './ImportMasterSubjectModal';
import { MasterSubjectsView } from './MasterSubjectsView';

interface SubjectsViewProps {
  subjects: Subject[];
  classes: ClassGroup[];
  majors?: Major[];
  masterSubjects?: MasterSubject[];
  onSaveSubjects: (subjects: Subject[]) => void;
  onSaveMasterSubjects?: (masterSubjects: MasterSubject[]) => void;
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  subjects,
  classes,
  majors = [],
  masterSubjects = [],
  onSaveSubjects,
  onSaveMasterSubjects
}) => {
  const [activeMainTab, setActiveMainTab] = useState<'class_subjects' | 'master_catalog'>('class_subjects');
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [isImportMasterModalOpen, setIsImportMasterModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form states for creating/editing subject
  const [name, setName] = useState('');
  const [classId, setClassId] = useState(selectedClassId);
  const [credits, setCredits] = useState<number>(2);
  const [type, setType] = useState<SubjectType>('Kết hợp (LT + TH)');
  const [totalTheoryPeriods, setTotalTheoryPeriods] = useState<number>(30);
  const [totalPracticeLessons, setTotalPracticeLessons] = useState<number>(3);
  const [maxAllowedAbsencePeriods, setMaxAllowedAbsencePeriods] = useState<number>(6);
  const [modalLessons, setModalLessons] = useState<Lesson[]>([]);
  const [gradeConfigs, setGradeConfigs] = useState<GradeWeightConfig[]>([]);

  // Active Subject Selection
  const currentClass = classes.find(c => c.id === selectedClassId) || classes[0];
  const classSubjects = subjects.filter(s => s.classId === selectedClassId);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(classSubjects[0]?.id || '');
  const activeSubject = subjects.find(s => s.id === selectedSubjectId) || classSubjects[0];

  // Luôn đảm bảo selectedSubjectId hợp lệ khi thay đổi lớp hoặc danh sách môn
  useEffect(() => {
    const currentSubs = subjects.filter(s => s.classId === selectedClassId);
    if (currentSubs.length > 0) {
      if (!currentSubs.some(s => s.id === selectedSubjectId)) {
        setSelectedSubjectId(currentSubs[0].id);
      }
    } else {
      setSelectedSubjectId('');
    }
  }, [selectedClassId, subjects]);

  // Lesson Filter in Active Subject View
  const [lessonFilter, setLessonFilter] = useState<'all' | 'theory' | 'team1' | 'team2'>('all');
  const [lessonSearch, setLessonSearch] = useState('');

  // Custom Quick Lesson Modal / Form State
  const [isCustomLessonModalOpen, setIsCustomLessonModalOpen] = useState(false);
  const [customLessonName, setCustomLessonName] = useState('');
  const [customLessonType, setCustomLessonType] = useState<'Lý thuyết' | 'Thực hành'>('Lý thuyết');
  const [customLessonTeam, setCustomLessonTeam] = useState<'Cả lớp' | 'Tổ 1' | 'Tổ 2' | 'both_teams'>('Cả lớp');
  const [customLessonPeriods, setCustomLessonPeriods] = useState<number>(4);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Helper recalculate totals from lessons
  const recalculateSubjectTotals = (currentLessons: Lesson[]) => {
    const theoryLessons = currentLessons.filter(l => l.type === 'Lý thuyết');
    const theoryPeriods = theoryLessons.reduce((sum, l) => sum + (l.periods || 4), 0);
    const thTeam1Count = currentLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 1').length;
    const thTeam2Count = currentLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 2').length;
    const thAllCount = currentLessons.filter(l => l.type === 'Thực hành' && (!l.teamAssignment || l.teamAssignment === 'Cả lớp')).length;
    const practiceCount = Math.max(thTeam1Count, thTeam2Count) + thAllCount;
    return {
      theoryPeriods: theoryPeriods > 0 ? theoryPeriods : 30,
      practiceCount: practiceCount > 0 ? practiceCount : 0
    };
  };

  // -------------------------------------------------------------
  // TRỰC TIẾP THÊM / SỬA / XÓA BÀI HỌC VÀO ACTIVE SUBJECT
  // -------------------------------------------------------------

  // Thêm 1 bài học (Lý thuyết, TH Tổ 1, TH Tổ 2) vào Môn học đang chọn
  const handleAddLessonToActiveSubject = (
    lessonType: 'Lý thuyết' | 'Thực hành',
    teamAssignment: 'Cả lớp' | 'Tổ 1' | 'Tổ 2' = 'Cả lớp',
    customPeriods?: number,
    customTitle?: string
  ) => {
    if (!activeSubject) {
      alert('Vui lòng chọn môn học trước khi thêm bài học!');
      return;
    }

    const currentLessons = activeSubject.lessons || [];
    const sameTypeCount = currentLessons.filter(
      l => l.type === lessonType && (teamAssignment === 'Cả lớp' ? (l.teamAssignment === 'Cả lớp' || !l.teamAssignment) : l.teamAssignment === teamAssignment)
    ).length;

    const nextNumber = sameTypeCount + 1;
    const defaultPeriods = customPeriods || (lessonType === 'Thực hành' ? 4 : 4);
    
    let defaultName = customTitle;
    if (!defaultName) {
      if (lessonType === 'Lý thuyết') {
        defaultName = `Bài LT ${nextNumber}: Nội dung bài lý thuyết mới`;
      } else if (teamAssignment === 'Tổ 1') {
        defaultName = `Bài TH ${nextNumber} (Tổ 1): Kỹ năng thực hành mới`;
      } else if (teamAssignment === 'Tổ 2') {
        defaultName = `Bài TH ${nextNumber} (Tổ 2): Kỹ năng thực hành mới`;
      } else {
        defaultName = `Bài TH ${nextNumber}: Kỹ năng thực hành mới`;
      }
    }

    const newLesson: Lesson = {
      id: `les-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      lessonNumber: nextNumber,
      name: defaultName,
      type: lessonType,
      periods: defaultPeriods,
      teamAssignment
    };

    const newLessons = [...currentLessons, newLesson];
    const totals = recalculateSubjectTotals(newLessons);

    const updatedSubjects = subjects.map(s => {
      if (s.id === activeSubject.id) {
        return {
          ...s,
          lessons: newLessons,
          totalTheoryPeriods: totals.theoryPeriods,
          totalPracticeLessons: totals.practiceCount
        };
      }
      return s;
    });

    onSaveSubjects(updatedSubjects);

    // Tự động chuyển filter để bài học vừa thêm chắc chắn hiển thị trong bảng
    if (lessonType === 'Lý thuyết') {
      if (lessonFilter === 'team1' || lessonFilter === 'team2') {
        setLessonFilter('theory');
      }
    } else if (teamAssignment === 'Tổ 1') {
      if (lessonFilter === 'theory' || lessonFilter === 'team2') {
        setLessonFilter('team1');
      }
    } else if (teamAssignment === 'Tổ 2') {
      if (lessonFilter === 'theory' || lessonFilter === 'team1') {
        setLessonFilter('team2');
      }
    }
    setLessonSearch(''); // Xóa tìm kiếm nếu có

    showToast(`Đã thêm thành công ${defaultName} vào môn ${activeSubject.name}!`);
  };

  // Thêm đồng thời bài Thực hành cho cả 2 Tổ (Tổ 1 và Tổ 2)
  const handleAddBothTeamsPracticeLesson = (customTitle?: string, periods: number = 4) => {
    if (!activeSubject) return;

    const currentLessons = activeSubject.lessons || [];
    const thTeam1Count = currentLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 1').length;
    const thTeam2Count = currentLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 2').length;
    const nextNumber = Math.max(thTeam1Count, thTeam2Count) + 1;

    const baseTitle = customTitle || `Bài TH ${nextNumber}: Kỹ năng thực hành lâm sàng`;

    const lessonT1: Lesson = {
      id: `les-${Date.now()}-t1-${Math.floor(Math.random() * 1000)}`,
      lessonNumber: nextNumber,
      name: `${baseTitle} (Tổ 1)`,
      type: 'Thực hành',
      periods,
      teamAssignment: 'Tổ 1'
    };

    const lessonT2: Lesson = {
      id: `les-${Date.now()}-t2-${Math.floor(Math.random() * 1000)}`,
      lessonNumber: nextNumber,
      name: `${baseTitle} (Tổ 2)`,
      type: 'Thực hành',
      periods,
      teamAssignment: 'Tổ 2'
    };

    const newLessons = [...currentLessons, lessonT1, lessonT2];
    const totals = recalculateSubjectTotals(newLessons);

    const updatedSubjects = subjects.map(s => {
      if (s.id === activeSubject.id) {
        return {
          ...s,
          lessons: newLessons,
          totalTheoryPeriods: totals.theoryPeriods,
          totalPracticeLessons: totals.practiceCount
        };
      }
      return s;
    });

    onSaveSubjects(updatedSubjects);
    setLessonFilter('all');
    setLessonSearch('');
    showToast(`Đã thêm đồng thời Bài Thực hành ${nextNumber} cho cả Tổ 1 và Tổ 2!`);
  };

  // Xóa bài học khỏi Active Subject
  const handleDeleteLessonFromActiveSubject = (lessonId: string) => {
    if (!activeSubject) return;
    const newLessons = (activeSubject.lessons || []).filter(l => l.id !== lessonId);
    const totals = recalculateSubjectTotals(newLessons);

    const updatedSubjects = subjects.map(s => {
      if (s.id === activeSubject.id) {
        return {
          ...s,
          lessons: newLessons,
          totalTheoryPeriods: totals.theoryPeriods,
          totalPracticeLessons: totals.practiceCount
        };
      }
      return s;
    });

    onSaveSubjects(updatedSubjects);
    showToast('Đã xóa bài học thành công!');
  };

  // Cập nhật thông tin bài học trong Active Subject
  const handleUpdateLessonInActiveSubject = (lessonId: string, updates: Partial<Lesson>) => {
    if (!activeSubject) return;
    const newLessons = (activeSubject.lessons || []).map(l => {
      if (l.id === lessonId) {
        return { ...l, ...updates };
      }
      return l;
    });

    const totals = recalculateSubjectTotals(newLessons);

    const updatedSubjects = subjects.map(s => {
      if (s.id === activeSubject.id) {
        return {
          ...s,
          lessons: newLessons,
          totalTheoryPeriods: totals.theoryPeriods,
          totalPracticeLessons: totals.practiceCount
        };
      }
      return s;
    });

    onSaveSubjects(updatedSubjects);
  };

  // Xử lý gửi Form thêm bài học tùy chỉnh
  const handleCustomLessonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customLessonName.trim()) return;

    if (customLessonType === 'Thực hành' && customLessonTeam === 'both_teams') {
      handleAddBothTeamsPracticeLesson(customLessonName.trim(), customLessonPeriods);
    } else {
      const team = customLessonTeam === 'both_teams' ? 'Cả lớp' : customLessonTeam;
      handleAddLessonToActiveSubject(customLessonType, team, customLessonPeriods, customLessonName.trim());
    }

    setCustomLessonName('');
    setIsCustomLessonModalOpen(false);
  };

  // Tự động sinh danh sách bài chuẩn theo số tín chỉ
  const handleAutoGenerateTemplateLessons = () => {
    if (!activeSubject) return;
    if (!confirm(`Bạn có chắc muốn tự động tạo lại danh sách bài giảng chuẩn cho môn "${activeSubject.name}" (${activeSubject.credits} tín chỉ)?`)) {
      return;
    }

    let generated: Lesson[] = [];
    if (activeSubject.credits === 1) {
      generated = [
        { id: `les-${Date.now()}-1`, lessonNumber: 1, name: 'Bài 1: Khái niệm & Nguyên lý cơ bản', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-2`, lessonNumber: 2, name: 'Bài 2: Quy phạm & Tiêu chuẩn ngành', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-3`, lessonNumber: 3, name: 'Bài 3: Ứng dụng & Tổng kết môn học', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' }
      ];
    } else if (activeSubject.credits === 2) {
      generated = [
        { id: `les-${Date.now()}-1`, lessonNumber: 1, name: 'Bài 1: Lý thuyết đại cương & Cơ sở môn học', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-2`, lessonNumber: 2, name: 'Bài 2: Chẩn đoán & Cơ chế tác động', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-3`, lessonNumber: 3, name: 'Bài 3: Phác đồ & Xử trí chuyên sâu', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-4`, lessonNumber: 4, name: 'Bài 4: Tổng hợp & Ôn tập kiểm tra', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' }
      ];
    } else if (activeSubject.credits === 2.5) {
      generated = [
        { id: `les-${Date.now()}-1`, lessonNumber: 1, name: 'Bài 1: Lý thuyết cơ sở & Quy trình kỹ thuật', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-2`, lessonNumber: 2, name: 'Bài 2: Nguyên tắc đảm bảo an toàn & Vô khuẩn', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-3`, lessonNumber: 1, name: 'Bài TH 1: Kỹ năng thăm khám & Đo dấu hiệu sinh tồn (Tổ 1)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 1' },
        { id: `les-${Date.now()}-4`, lessonNumber: 1, name: 'Bài TH 1: Kỹ năng thăm khám & Đo dấu hiệu sinh tồn (Tổ 2)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 2' },
        { id: `les-${Date.now()}-5`, lessonNumber: 2, name: 'Bài TH 2: Kỹ thuật tiêm truyền & Dùng thuốc (Tổ 1)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 1' },
        { id: `les-${Date.now()}-6`, lessonNumber: 2, name: 'Bài TH 2: Kỹ thuật tiêm truyền & Dùng thuốc (Tổ 2)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 2' },
        { id: `les-${Date.now()}-7`, lessonNumber: 3, name: 'Bài TH 3: Chăm sóc & Xử lý tình huống lâm sàng (Tổ 1)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 1' },
        { id: `les-${Date.now()}-8`, lessonNumber: 3, name: 'Bài TH 3: Chăm sóc & Xử lý tình huống lâm sàng (Tổ 2)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 2' }
      ];
    } else {
      generated = [
        { id: `les-${Date.now()}-1`, lessonNumber: 1, name: 'Bài 1: Hệ tim mạch & Tuần hoàn đại cương', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-2`, lessonNumber: 2, name: 'Bài 2: Hệ hô hấp & Trao đổi khí', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-3`, lessonNumber: 3, name: 'Bài 3: Hệ tiêu hóa & Tiết niệu', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-4`, lessonNumber: 4, name: 'Bài 4: Hệ thần kinh & Cảm giác', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
        { id: `les-${Date.now()}-5`, lessonNumber: 1, name: 'Bài TH 1: Quan sát mô hình tim phổi và mạch máu (Tổ 1)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 1' },
        { id: `les-${Date.now()}-6`, lessonNumber: 1, name: 'Bài TH 1: Quan sát mô hình tim phổi và mạch máu (Tổ 2)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 2' },
        { id: `les-${Date.now()}-7`, lessonNumber: 2, name: 'Bài TH 2: Định nhóm máu ABO và đo huyết áp (Tổ 1)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 1' },
        { id: `les-${Date.now()}-8`, lessonNumber: 2, name: 'Bài TH 2: Định nhóm máu ABO và đo huyết áp (Tổ 2)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 2' },
        { id: `les-${Date.now()}-9`, lessonNumber: 3, name: 'Bài TH 3: Khám phản xạ thần kinh và cảm giác (Tổ 1)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 1' },
        { id: `les-${Date.now()}-10`, lessonNumber: 3, name: 'Bài TH 3: Khám phản xạ thần kinh và cảm giác (Tổ 2)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 2' }
      ];
    }

    const totals = recalculateSubjectTotals(generated);
    const updatedSubjects = subjects.map(s => {
      if (s.id === activeSubject.id) {
        return {
          ...s,
          lessons: generated,
          totalTheoryPeriods: totals.theoryPeriods,
          totalPracticeLessons: totals.practiceCount
        };
      }
      return s;
    });

    onSaveSubjects(updatedSubjects);
    showToast(`Đã tự động tạo ${generated.length} bài học chuẩn cho môn ${activeSubject.name}!`);
  };

  // -------------------------------------------------------------
  // MODAL TẠO MỚI / CHỈNH SỬA MÔN HỌC
  // -------------------------------------------------------------

  const handleOpenCreate = () => {
    setName('');
    setClassId(selectedClassId);
    setCredits(2);
    setType('Kết hợp (LT + TH)');
    setTotalTheoryPeriods(30);
    setTotalPracticeLessons(3);
    setMaxAllowedAbsencePeriods(6);
    
    // Tạo sẵn bài học mẫu cho modal
    const defaultLessons: Lesson[] = [
      { id: `les-${Date.now()}-1`, lessonNumber: 1, name: 'Bài LT 1: Lý thuyết đại cương', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
      { id: `les-${Date.now()}-2`, lessonNumber: 2, name: 'Bài LT 2: Kiến thức chuyên đề', type: 'Lý thuyết', periods: 4, teamAssignment: 'Cả lớp' },
      { id: `les-${Date.now()}-3`, lessonNumber: 1, name: 'Bài TH 1: Kỹ năng cơ bản (Tổ 1)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 1' },
      { id: `les-${Date.now()}-4`, lessonNumber: 1, name: 'Bài TH 1: Kỹ năng cơ bản (Tổ 2)', type: 'Thực hành', periods: 4, teamAssignment: 'Tổ 2' }
    ];
    setModalLessons(defaultLessons);
    setGradeConfigs(getDefaultGradeConfigs(2));
    setEditingSubject(null);
    setIsCreatingNew(true);
  };

  const handleOpenEdit = (subject: Subject) => {
    setEditingSubject(subject);
    setName(subject.name);
    setClassId(subject.classId);
    setCredits(subject.credits);
    setType(subject.type);
    setTotalTheoryPeriods(subject.totalTheoryPeriods);
    setTotalPracticeLessons(subject.totalPracticeLessons);
    setMaxAllowedAbsencePeriods(subject.maxAllowedAbsencePeriods);
    setModalLessons([...(subject.lessons || [])]);
    setGradeConfigs([...(subject.gradeConfigs || [])]);
    setIsCreatingNew(true);
  };

  const handleCreditChange = (newCredits: number) => {
    setCredits(newCredits);
    const defaultConfigs = getDefaultGradeConfigs(newCredits, type);
    setGradeConfigs(defaultConfigs);

    if (newCredits === 1) {
      setTotalTheoryPeriods(15);
      setMaxAllowedAbsencePeriods(3);
    } else if (newCredits === 2) {
      setTotalTheoryPeriods(30);
      setMaxAllowedAbsencePeriods(6);
    } else if (newCredits === 2.5) {
      setTotalTheoryPeriods(30);
      setTotalPracticeLessons(3);
      setMaxAllowedAbsencePeriods(6);
    } else if (newCredits === 3.5) {
      setTotalTheoryPeriods(45);
      setTotalPracticeLessons(4);
      setMaxAllowedAbsencePeriods(9);
    }
  };

  // Thêm bài học trong Modal
  const handleAddLessonToModal = (lessonType: 'Lý thuyết' | 'Thực hành', teamAssignment: 'Cả lớp' | 'Tổ 1' | 'Tổ 2' = 'Cả lớp') => {
    const sameTypeCount = modalLessons.filter(l => l.type === lessonType && l.teamAssignment === teamAssignment).length;
    const nextNumber = sameTypeCount + 1;
    const newLesson: Lesson = {
      id: `les-${Date.now()}-${modalLessons.length + 1}`,
      lessonNumber: nextNumber,
      name: lessonType === 'Thực hành' 
        ? `Bài TH ${nextNumber} (${teamAssignment}): Nội dung bài học mới`
        : `Bài LT ${nextNumber}: Nội dung bài học mới`,
      type: lessonType,
      periods: 4,
      teamAssignment
    };
    setModalLessons([...modalLessons, newLesson]);
  };

  const handleAddBothTeamsToModal = () => {
    const thTeam1Count = modalLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 1').length;
    const thTeam2Count = modalLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 2').length;
    const nextNumber = Math.max(thTeam1Count, thTeam2Count) + 1;

    const lessonT1: Lesson = {
      id: `les-${Date.now()}-t1-${modalLessons.length + 1}`,
      lessonNumber: nextNumber,
      name: `Bài TH ${nextNumber}: Kỹ năng thực hành (Tổ 1)`,
      type: 'Thực hành',
      periods: 4,
      teamAssignment: 'Tổ 1'
    };

    const lessonT2: Lesson = {
      id: `les-${Date.now()}-t2-${modalLessons.length + 2}`,
      lessonNumber: nextNumber,
      name: `Bài TH ${nextNumber}: Kỹ năng thực hành (Tổ 2)`,
      type: 'Thực hành',
      periods: 4,
      teamAssignment: 'Tổ 2'
    };

    setModalLessons([...modalLessons, lessonT1, lessonT2]);
  };

  const handleRemoveLessonFromModal = (lessonId: string) => {
    setModalLessons(modalLessons.filter(l => l.id !== lessonId));
  };

  const handleSaveSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const totals = recalculateSubjectTotals(modalLessons);

    if (editingSubject) {
      // Update
      const updated = subjects.map(s => {
        if (s.id === editingSubject.id) {
          return {
            ...s,
            name: name.trim(),
            classId,
            credits,
            type,
            totalTheoryPeriods: totals.theoryPeriods,
            totalPracticeLessons: totals.practiceCount,
            maxAllowedAbsencePeriods,
            lessons: modalLessons,
            gradeConfigs
          };
        }
        return s;
      });
      onSaveSubjects(updated);
      showToast(`Đã lưu thông số môn "${name.trim()}" thành công!`);
    } else {
      // New
      const newSubject: Subject = {
        id: `sub-${Date.now()}`,
        classId,
        name: name.trim(),
        credits,
        type,
        totalTheoryPeriods: totals.theoryPeriods,
        totalPracticeLessons: totals.practiceCount,
        maxAllowedAbsencePeriods,
        lessons: modalLessons,
        gradeConfigs
      };
      onSaveSubjects([...subjects, newSubject]);
      setSelectedSubjectId(newSubject.id);
      showToast(`Đã tạo mới môn học "${newSubject.name}" cho lớp!`);
    }

    setIsCreatingNew(false);
    setEditingSubject(null);
  };

  const handleDeleteSubject = (subjectId: string) => {
    const target = subjects.find(s => s.id === subjectId);
    if (confirm(`Bạn có chắc chắn muốn xóa môn học "${target?.name || ''}" khỏi lớp?`)) {
      const updated = subjects.filter(s => s.id !== subjectId);
      onSaveSubjects(updated);
      if (selectedSubjectId === subjectId) {
        setSelectedSubjectId(updated[0]?.id || '');
      }
      showToast('Đã xóa môn học khỏi danh sách!');
    }
  };

  // Filter lessons in active subject
  const currentSubjectLessons = activeSubject?.lessons || [];
  const filteredLessons = currentSubjectLessons.filter(l => {
    if (lessonFilter === 'theory' && l.type !== 'Lý thuyết') return false;
    if (lessonFilter === 'team1' && (l.type !== 'Thực hành' || l.teamAssignment !== 'Tổ 1')) return false;
    if (lessonFilter === 'team2' && (l.type !== 'Thực hành' || l.teamAssignment !== 'Tổ 2')) return false;
    if (lessonSearch.trim()) {
      const query = lessonSearch.toLowerCase();
      return l.name.toLowerCase().includes(query) || (l.teamAssignment || '').toLowerCase().includes(query);
    }
    return true;
  });

  const ltCount = currentSubjectLessons.filter(l => l.type === 'Lý thuyết').length;
  const th1Count = currentSubjectLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 1').length;
  const th2Count = currentSubjectLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 2').length;
  const thAllCount = currentSubjectLessons.filter(l => l.type === 'Thực hành' && (!l.teamAssignment || l.teamAssignment === 'Cả lớp')).length;

  // Handler import batch subjects from Master Modal
  const handleImportSubjectsFromMaster = (newSubs: Subject[]) => {
    const updated = [...subjects, ...newSubs];
    onSaveSubjects(updated);
    if (newSubs.length > 0) {
      setSelectedSubjectId(newSubs[0].id);
    }
    showToast(`Đã nạp thành công ${newSubs.length} môn học vào lớp ${currentClass?.name}!`);
  };

  // Handler import single master subject to a class (from MasterSubjectsView)
  const handleImportSingleMasterToClass = (newSub: Subject) => {
    const updated = [...subjects, newSub];
    onSaveSubjects(updated);
    if (newSub.classId === selectedClassId) {
      setSelectedSubjectId(newSub.id);
    }
  };

  // Handler save current class subject to master catalog
  const handleSaveSubjectToMasterCatalog = (sub: Subject) => {
    if (!onSaveMasterSubjects) return;
    const targetMajor = majors.find(m => m.id === currentClass?.majorId);
    const timestamp = Date.now();
    const newMaster: MasterSubject = {
      id: `ms-${timestamp}`,
      name: sub.name,
      code: sub.code,
      majorId: targetMajor?.id || 'major-chung',
      majorName: targetMajor?.name || 'Môn học chung',
      credits: sub.credits,
      type: sub.type,
      totalTheoryPeriods: sub.totalTheoryPeriods,
      totalPracticeLessons: sub.totalPracticeLessons,
      maxAllowedAbsencePeriods: sub.maxAllowedAbsencePeriods,
      lessons: (sub.lessons || []).map((l, idx) => ({ ...l, id: `les-${timestamp}-${idx + 1}` })),
      gradeConfigs: (sub.gradeConfigs || []).map((g, idx) => ({ ...g, id: `gc-${timestamp}-${idx + 1}` }))
    };

    onSaveMasterSubjects([...masterSubjects, newMaster]);
    showToast(`Đã lưu môn "${sub.name}" vào Ngân hàng Môn học của ngành!`);
  };

  return (
    <div className="space-y-6">
      
      {/* Notification Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-xs">
        <div className="inline-flex rounded-xl p-1 bg-slate-100 gap-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveMainTab('class_subjects')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeMainTab === 'class_subjects'
                ? 'bg-white text-orange-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Môn học theo Lớp ({subjects.length} môn)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMainTab('master_catalog')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeMainTab === 'master_catalog'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Library className="w-4 h-4 text-indigo-600" />
            <span>Ngân hàng Môn học theo Ngành ({masterSubjects.length} môn chuẩn)</span>
          </button>
        </div>

        {activeMainTab === 'class_subjects' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsImportMasterModalOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-emerald-200" />
              <span>Tìm & Nạp Môn từ Ngân hàng Ngành</span>
            </button>
            <button
              onClick={handleOpenCreate}
              className="px-3.5 py-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Môn tùy chỉnh</span>
            </button>
          </div>
        )}
      </div>

      {/* VIEW MODE 2: NGÂN HÀNG MÔN HỌC THEO NGÀNH */}
      {activeMainTab === 'master_catalog' && onSaveMasterSubjects && (
        <MasterSubjectsView
          masterSubjects={masterSubjects}
          majors={majors}
          classes={classes}
          existingSubjects={subjects}
          onSaveMasterSubjects={onSaveMasterSubjects}
          onImportToClass={handleImportSingleMasterToClass}
        />
      )}

      {/* VIEW MODE 1: MÔN HỌC THEO TỪNG LỚP */}
      {activeMainTab === 'class_subjects' && (
        <div className="space-y-6">

          {/* Selector Lớp học */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <BookOpen className="w-5 h-5 text-orange-600" />
              <span className="font-bold text-slate-800 text-sm">Chọn Lớp quản lý môn học:</span>
              <div className="flex flex-wrap gap-2">
                {classes.map(c => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedClassId(c.id);
                      const firstSub = subjects.find(s => s.classId === c.id);
                      if (firstSub) setSelectedSubjectId(firstSub.id);
                    }}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition ${
                      selectedClassId === c.id
                        ? 'bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-md'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {c.name} ({subjects.filter(s => s.classId === c.id).length} môn)
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsImportMasterModalOpen(true)}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Nạp môn từ Ngân hàng ngành</span>
              </button>
            </div>
          </div>

      {/* Grid Danh sách Môn học của Lớp & Chi tiết */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Danh sách thẻ Môn học */}
        <div className="space-y-3 lg:col-span-1">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Các môn học lớp {currentClass?.name} ({classSubjects.length})
            </h3>
          </div>

          {classSubjects.length > 0 ? (
            <div className="space-y-2.5">
              {classSubjects.map(sub => {
                const isSelected = sub.id === activeSubject?.id;
                const subLessons = sub.lessons || [];
                const subLt = subLessons.filter(l => l.type === 'Lý thuyết').length;
                const subTh1 = subLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 1').length;
                const subTh2 = subLessons.filter(l => l.type === 'Thực hành' && l.teamAssignment === 'Tổ 2').length;

                return (
                  <div
                    key={sub.id}
                    onClick={() => setSelectedSubjectId(sub.id)}
                    className={`p-4 rounded-2xl border transition cursor-pointer text-left relative group ${
                      isSelected
                        ? 'bg-orange-50/80 border-orange-400 ring-2 ring-orange-500/20 shadow-md'
                        : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-red-100 text-red-800 text-[10px] font-black rounded">
                            {sub.credits} Tín chỉ
                          </span>
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-semibold rounded">
                            {sub.type}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm mt-1.5 leading-snug">
                          {sub.name}
                        </h4>
                      </div>

                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEdit(sub);
                          }}
                          className="p-1 text-slate-400 hover:text-blue-600 rounded-md"
                          title="Sửa môn học"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSubject(sub.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 rounded-md"
                          title="Xóa môn học"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                      <div>
                        <span className="text-slate-400">LT tối đa vắng:</span>{' '}
                        <strong className="text-red-700">{sub.maxAllowedAbsencePeriods} tiết</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Tổng bài học:</span>{' '}
                        <strong className="text-slate-800">{subLessons.length} bài</strong>
                      </div>
                    </div>

                    {/* Badge bài học chi tiết */}
                    <div className="mt-2 flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                      <span className="px-1.5 py-0.5 bg-amber-50 text-amber-800 rounded border border-amber-200/60">
                        {subLt} bài LT
                      </span>
                      {(subTh1 > 0 || subTh2 > 0) && (
                        <span className="px-1.5 py-0.5 bg-blue-50 text-blue-800 rounded border border-blue-200/60">
                          {subTh1} TH (T1) | {subTh2} TH (T2)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400">
              <BookOpen className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-medium">Lớp này chưa có môn học nào</p>
              <button
                onClick={handleOpenCreate}
                className="mt-3 px-3 py-1.5 bg-orange-600 text-white text-xs font-bold rounded-xl"
              >
                + Thêm môn học ngay
              </button>
            </div>
          )}
        </div>

        {/* Chi tiết Môn học & Quản lý Bài học theo Tổ */}
        <div className="lg:col-span-2 space-y-5">
          {activeSubject ? (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-6">
              
              {/* Header chi tiết môn */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 bg-red-600 text-white text-xs font-black rounded-lg">
                      {activeSubject.credits} Tín chỉ
                    </span>
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs font-bold rounded-lg">
                      {activeSubject.type}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      Lớp {currentClass?.name}
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 mt-1">
                    {activeSubject.name}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleAutoGenerateTemplateLessons}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl border border-slate-200 transition flex items-center gap-1.5 shadow-2xs"
                    title="Tự động tạo danh sách bài học chuẩn theo số tín chỉ"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Tạo bài chuẩn</span>
                  </button>

                  <button
                    onClick={() => handleOpenEdit(activeSubject)}
                    className="px-3.5 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs rounded-xl border border-orange-200 transition flex items-center gap-1.5"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Chỉnh sửa thông số</span>
                  </button>
                </div>
              </div>

              {/* Quy chế vắng & Cấu hình kiểm tra */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Khối quy định vắng */}
                <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 font-bold text-amber-900 text-xs uppercase tracking-wide">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Quy định xét dự thi (KĐĐKDT)</span>
                  </div>
                  <ul className="text-xs text-slate-700 space-y-1.5">
                    <li className="flex items-start gap-1.5">
                      <span className="text-red-600 font-bold">•</span>
                      <span>
                        <strong>Môn Lý thuyết:</strong> Vắng quá <span className="font-bold text-red-600">{activeSubject.maxAllowedAbsencePeriods} tiết</span> sẽ bị <strong>KĐĐKDT</strong> (trừ khi đã học bù).
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-red-600 font-bold">•</span>
                      <span>
                        <strong>Môn Thực hành:</strong> Vắng <strong>1 bài thực hành</strong> sẽ bị <strong>KĐĐKDT</strong> (nếu chưa hoàn thành học bù).
                      </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-red-600 font-bold">•</span>
                      <span>
                        <strong>Điểm TB kiểm tra:</strong> Đạt dưới <strong>5.0</strong> là <strong>KĐĐKDT</strong>.
                      </span>
                    </li>
                  </ul>
                </div>

                {/* Khối cấu hình cột điểm kiểm tra */}
                <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2 font-bold text-blue-900 text-xs uppercase tracking-wide">
                    <Award className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Quy định bài kiểm tra ({activeSubject.credits} TC)</span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-700">
                    <p className="text-[11px] text-slate-500">Hệ thống áp dụng chuẩn hệ số theo số tín chỉ:</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(activeSubject.gradeConfigs && activeSubject.gradeConfigs.length > 0
                        ? activeSubject.gradeConfigs 
                        : getDefaultGradeConfigs(activeSubject.credits, activeSubject.type)
                      ).map(c => (
                        <span key={c.id} className="px-2.5 py-1 bg-white border border-blue-200 rounded-lg text-xs font-bold text-blue-800 shadow-2xs">
                          {c.name} (Hệ số {c.weight})
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500 pt-1">
                      <em>Công thức: ĐTB = Tổng (Điểm × Hệ số) / Tổng hệ số</em>
                    </p>
                  </div>
                </div>

              </div>

              {/* BỘ NÚT THAO TÁC NHANH THÊM BÀI HỌC */}
              <div className="p-4 bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl space-y-3 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Plus className="w-4 h-4 text-amber-400" />
                    <span className="font-bold text-xs uppercase tracking-wider text-amber-300">
                      Thao tác thêm bài giảng & bài thực hành theo tổ
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setCustomLessonName('');
                      setIsCustomLessonModalOpen(true);
                    }}
                    className="text-[11px] font-semibold text-slate-300 hover:text-white underline underline-offset-2"
                  >
                    + Thêm bài học tùy chỉnh
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                  
                  {/* Nút Thêm bài Lý thuyết */}
                  <button
                    type="button"
                    onClick={() => handleAddLessonToActiveSubject('Lý thuyết', 'Cả lớp')}
                    className="p-2.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 hover:border-amber-400 rounded-xl transition text-left group flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-amber-300">Lý thuyết</span>
                      <Plus className="w-3.5 h-3.5 text-amber-400 group-hover:scale-125 transition-transform" />
                    </div>
                    <div className="mt-1">
                      <div className="font-bold text-xs text-white">+ Bài Lý thuyết</div>
                      <div className="text-[10px] text-amber-200/80">Cả lớp • 4 tiết</div>
                    </div>
                  </button>

                  {/* Nút Thêm bài TH Tổ 1 */}
                  <button
                    type="button"
                    onClick={() => handleAddLessonToActiveSubject('Thực hành', 'Tổ 1')}
                    className="p-2.5 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/40 hover:border-blue-400 rounded-xl transition text-left group flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-blue-300">Thực hành</span>
                      <Plus className="w-3.5 h-3.5 text-blue-400 group-hover:scale-125 transition-transform" />
                    </div>
                    <div className="mt-1">
                      <div className="font-bold text-xs text-white">+ Bài TH (Tổ 1)</div>
                      <div className="text-[10px] text-blue-200/80">Dành riêng cho Tổ 1</div>
                    </div>
                  </button>

                  {/* Nút Thêm bài TH Tổ 2 */}
                  <button
                    type="button"
                    onClick={() => handleAddLessonToActiveSubject('Thực hành', 'Tổ 2')}
                    className="p-2.5 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 hover:border-indigo-400 rounded-xl transition text-left group flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-300">Thực hành</span>
                      <Plus className="w-3.5 h-3.5 text-indigo-400 group-hover:scale-125 transition-transform" />
                    </div>
                    <div className="mt-1">
                      <div className="font-bold text-xs text-white">+ Bài TH (Tổ 2)</div>
                      <div className="text-[10px] text-indigo-200/80">Dành riêng cho Tổ 2</div>
                    </div>
                  </button>

                  {/* Nút Thêm bài TH Cả 2 Tổ */}
                  <button
                    type="button"
                    onClick={() => handleAddBothTeamsPracticeLesson()}
                    className="p-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 hover:border-emerald-400 rounded-xl transition text-left group flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-300">Đồng thời</span>
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-125 transition-transform" />
                    </div>
                    <div className="mt-1">
                      <div className="font-bold text-xs text-white">+ TH Cả 2 Tổ</div>
                      <div className="text-[10px] text-emerald-200/80">Tự động tạo cho T1 & T2</div>
                    </div>
                  </button>

                </div>
              </div>

              {/* Danh sách Bài học của Môn & Bảng chi tiết */}
              <div className="space-y-3">
                
                {/* Bộ lọc bài học */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      onClick={() => setLessonFilter('all')}
                      className={`px-3 py-1 text-xs font-bold rounded-xl transition ${
                        lessonFilter === 'all'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Tất cả bài học ({currentSubjectLessons.length})
                    </button>
                    <button
                      onClick={() => setLessonFilter('theory')}
                      className={`px-3 py-1 text-xs font-bold rounded-xl transition ${
                        lessonFilter === 'theory'
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/60'
                      }`}
                    >
                      Lý thuyết ({ltCount})
                    </button>
                    <button
                      onClick={() => setLessonFilter('team1')}
                      className={`px-3 py-1 text-xs font-bold rounded-xl transition ${
                        lessonFilter === 'team1'
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200/60'
                      }`}
                    >
                      Thực hành Tổ 1 ({th1Count})
                    </button>
                    <button
                      onClick={() => setLessonFilter('team2')}
                      className={`px-3 py-1 text-xs font-bold rounded-xl transition ${
                        lessonFilter === 'team2'
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200/60'
                      }`}
                    >
                      Thực hành Tổ 2 ({th2Count})
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Tìm bài học..."
                      value={lessonSearch}
                      onChange={(e) => setLessonSearch(e.target.value)}
                      className="pl-8 pr-3 py-1 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-1 focus:ring-orange-500 w-44"
                    />
                  </div>
                </div>

                {/* Bảng danh sách bài học */}
                <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                  {filteredLessons.length > 0 ? (
                    <table className="w-full text-left text-xs text-slate-700">
                      <thead className="bg-slate-100 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                        <tr>
                          <th className="p-3 w-12 text-center">STT</th>
                          <th className="p-3">Tên Bài học (Có thể chỉnh sửa trực tiếp)</th>
                          <th className="p-3 text-center w-28">Loại bài</th>
                          <th className="p-3 text-center w-28">Đối tượng</th>
                          <th className="p-3 text-center w-24">Số tiết</th>
                          <th className="p-3 text-center w-14">Xóa</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {filteredLessons.map((lesson, idx) => (
                          <tr key={lesson.id} className="hover:bg-orange-50/30 transition-colors">
                            <td className="p-3 text-center font-bold text-slate-400">{idx + 1}</td>
                            <td className="p-3">
                              <input
                                type="text"
                                value={lesson.name}
                                onChange={(e) => {
                                  handleUpdateLessonInActiveSubject(lesson.id, { name: e.target.value });
                                }}
                                placeholder="Nhập tên bài học..."
                                className="w-full p-1.5 bg-transparent hover:bg-slate-50 focus:bg-white border border-transparent hover:border-slate-200 focus:border-orange-400 rounded-lg text-xs font-semibold text-slate-900 transition"
                              />
                            </td>
                            <td className="p-3 text-center">
                              <select
                                value={lesson.type}
                                onChange={(e) => {
                                  const newType = e.target.value as 'Lý thuyết' | 'Thực hành';
                                  handleUpdateLessonInActiveSubject(lesson.id, { 
                                    type: newType,
                                    teamAssignment: newType === 'Lý thuyết' ? 'Cả lớp' : (lesson.teamAssignment === 'Cả lớp' ? 'Tổ 1' : lesson.teamAssignment)
                                  });
                                }}
                                className={`p-1 font-bold rounded-lg border text-xs ${
                                  lesson.type === 'Lý thuyết'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-blue-50 text-blue-800 border-blue-200'
                                }`}
                              >
                                <option value="Lý thuyết">Lý thuyết</option>
                                <option value="Thực hành">Thực hành</option>
                              </select>
                            </td>
                            <td className="p-3 text-center">
                              <select
                                value={lesson.teamAssignment || 'Cả lớp'}
                                onChange={(e) => {
                                  handleUpdateLessonInActiveSubject(lesson.id, { 
                                    teamAssignment: e.target.value as any 
                                  });
                                }}
                                className={`p-1 font-semibold rounded-lg border text-xs ${
                                  lesson.teamAssignment === 'Tổ 1'
                                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                                    : lesson.teamAssignment === 'Tổ 2'
                                    ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                }`}
                              >
                                <option value="Cả lớp">Cả lớp</option>
                                <option value="Tổ 1">Tổ 1</option>
                                <option value="Tổ 2">Tổ 2</option>
                              </select>
                            </td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <input
                                  type="number"
                                  min={1}
                                  max={20}
                                  value={lesson.periods || 4}
                                  onChange={(e) => {
                                    handleUpdateLessonInActiveSubject(lesson.id, { 
                                      periods: Math.max(1, Number(e.target.value) || 1) 
                                    });
                                  }}
                                  className="w-12 p-1 text-center font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                                />
                                <span className="text-[11px] text-slate-500 font-medium">tiết</span>
                              </div>
                            </td>
                            <td className="p-3 text-center">
                              <button
                                onClick={() => handleDeleteLessonFromActiveSubject(lesson.id)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="Xóa bài học này"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="p-8 text-center bg-slate-50/50 text-slate-400 space-y-2">
                      <ListOrdered className="w-8 h-8 mx-auto text-slate-300" />
                      <p className="text-xs font-medium">Chưa có bài học nào trong danh mục này</p>
                      <div className="flex justify-center gap-2 pt-1">
                        <button
                          onClick={() => handleAddLessonToActiveSubject('Lý thuyết', 'Cả lớp')}
                          className="px-3 py-1 bg-amber-500 text-white font-bold text-xs rounded-xl"
                        >
                          + Thêm bài Lý thuyết
                        </button>
                        <button
                          onClick={() => handleAddLessonToActiveSubject('Thực hành', 'Tổ 1')}
                          className="px-3 py-1 bg-blue-500 text-white font-bold text-xs rounded-xl"
                        >
                          + Thêm bài TH Tổ 1
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>

            </div>
          ) : (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-400">
              <p>Chọn một môn học bên trái để xem và chỉnh sửa chi tiết.</p>
            </div>
          )}
        </div>

      </div>

      {/* MODAL THÊM BÀI HỌC TÙY CHỈNH */}
      {isCustomLessonModalOpen && activeSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-orange-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Thêm bài học mới cho môn {activeSubject.name}
                </h3>
              </div>
              <button
                onClick={() => setIsCustomLessonModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCustomLessonSubmit} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Tên Bài học *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="VD: Bài 3: Kỹ thuật tiêm tĩnh mạch..."
                  value={customLessonName}
                  onChange={(e) => setCustomLessonName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Loại bài
                  </label>
                  <select
                    value={customLessonType}
                    onChange={(e) => {
                      const t = e.target.value as any;
                      setCustomLessonType(t);
                      if (t === 'Lý thuyết') {
                        setCustomLessonTeam('Cả lớp');
                      } else {
                        setCustomLessonTeam('both_teams');
                      }
                    }}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                  >
                    <option value="Lý thuyết">Lý thuyết</option>
                    <option value="Thực hành">Thực hành</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Phân đối tượng
                  </label>
                  <select
                    value={customLessonTeam}
                    onChange={(e) => setCustomLessonTeam(e.target.value as any)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                  >
                    {customLessonType === 'Lý thuyết' ? (
                      <option value="Cả lớp">Cả lớp</option>
                    ) : (
                      <>
                        <option value="both_teams">Tự động tạo cả 2 Tổ (T1 & T2)</option>
                        <option value="Tổ 1">Chỉ Tổ 1</option>
                        <option value="Tổ 2">Chỉ Tổ 2</option>
                        <option value="Cả lớp">Cả lớp chung</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Số tiết học (tiết)
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={customLessonPeriods}
                  onChange={(e) => setCustomLessonPeriods(Number(e.target.value))}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCustomLessonModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold text-xs rounded-xl shadow-md"
                >
                  Thêm vào môn học
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA MÔN HỌC */}
      {isCreatingNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl p-6 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingSubject ? 'Chỉnh sửa Môn học & Cấu hình' : 'Thêm Môn học mới cho lớp'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Thiết lập thông số tín chỉ, quy định vắng, bài kiểm tra và danh sách bài giảng
                </p>
              </div>
              <button
                onClick={() => setIsCreatingNew(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubjectSubmit} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Tên Môn học *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Dược lý học, Giải phẫu bệnh, Kỹ thuật Điều dưỡng..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Lớp áp dụng
                  </label>
                  <select
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-orange-500"
                  >
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Số Tín chỉ * (Chọn 1, 2, 2.5, 3.5...)
                  </label>
                  <select
                    value={credits}
                    onChange={(e) => handleCreditChange(Number(e.target.value))}
                    className="w-full p-2.5 bg-orange-50 border border-orange-200 text-orange-900 rounded-xl text-sm font-bold focus:bg-white focus:ring-2 focus:ring-orange-500"
                  >
                    <option value={1}>1 Tín chỉ (2 bài KT: 1 HS1 + 1 HS2)</option>
                    <option value={2}>2 Tín chỉ (2 bài KT: 1 HS1 + 1 HS2)</option>
                    <option value={2.5}>2.5 Tín chỉ (2 bài KT: 1 TH HS1 + 1 LT HS2)</option>
                    <option value={3.5}>3.5 Tín chỉ (3 bài KT: 1 LT HS2 + 2 TH HS1)</option>
                    <option value={3}>3 Tín chỉ</option>
                    <option value={4}>4 Tín chỉ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Phân loại môn
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as SubjectType)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="Lý thuyết">Lý thuyết thuần túy</option>
                    <option value="Thực hành">Thực hành thuần túy</option>
                    <option value="Kết hợp (LT + TH)">Kết hợp (Lý thuyết + Thực hành)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Số tiết vắng tối đa cho phép (LT) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={maxAllowedAbsencePeriods}
                    onChange={(e) => setMaxAllowedAbsencePeriods(Number(e.target.value))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-red-700 focus:bg-white focus:ring-2 focus:ring-orange-500"
                  />
                  <span className="text-[10px] text-slate-500">Vắng quá số tiết này sẽ bị KĐĐKDT</span>
                </div>
              </div>

              {/* QUẢN LÝ DANH SÁCH BÀI HỌC TRONG MODAL */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 block">
                    Danh sách bài học của môn ({modalLessons.length} bài):
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleAddLessonToModal('Lý thuyết', 'Cả lớp')}
                      className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] rounded-lg border border-amber-200"
                    >
                      + Thêm LT
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddLessonToModal('Thực hành', 'Tổ 1')}
                      className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-[11px] rounded-lg border border-blue-200"
                    >
                      + TH Tổ 1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddLessonToModal('Thực hành', 'Tổ 2')}
                      className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-bold text-[11px] rounded-lg border border-indigo-200"
                    >
                      + TH Tổ 2
                    </button>
                    <button
                      type="button"
                      onClick={handleAddBothTeamsToModal}
                      className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[11px] rounded-lg border border-emerald-200"
                    >
                      + TH Cả 2 Tổ
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 border border-slate-200 rounded-xl p-2 bg-slate-50/50">
                  {modalLessons.map((l, i) => (
                    <div key={l.id} className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200 text-xs">
                      <span className="w-5 text-center font-bold text-slate-400">{i + 1}</span>
                      <input
                        type="text"
                        value={l.name}
                        onChange={(e) => {
                          const updated = [...modalLessons];
                          updated[i].name = e.target.value;
                          setModalLessons(updated);
                        }}
                        className="flex-1 p-1 bg-white border border-slate-300 rounded font-medium text-slate-800 text-xs"
                      />
                      <select
                        value={l.type}
                        onChange={(e) => {
                          const updated = [...modalLessons];
                          updated[i].type = e.target.value as any;
                          setModalLessons(updated);
                        }}
                        className="p-1 bg-slate-50 border border-slate-300 rounded text-[11px] font-bold"
                      >
                        <option value="Lý thuyết">Lý thuyết</option>
                        <option value="Thực hành">Thực hành</option>
                      </select>
                      <select
                        value={l.teamAssignment || 'Cả lớp'}
                        onChange={(e) => {
                          const updated = [...modalLessons];
                          updated[i].teamAssignment = e.target.value as any;
                          setModalLessons(updated);
                        }}
                        className="p-1 bg-slate-50 border border-slate-300 rounded text-[11px] font-semibold"
                      >
                        <option value="Cả lớp">Cả lớp</option>
                        <option value="Tổ 1">Tổ 1</option>
                        <option value="Tổ 2">Tổ 2</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveLessonFromModal(l.id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                        title="Xóa bài này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cấu hình cột điểm */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 block">
                    Cấu hình các cột điểm kiểm tra ({gradeConfigs.length} cột):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const newId = `kt_${Date.now()}_hs1`;
                      setGradeConfigs([
                        ...gradeConfigs,
                        { id: newId, name: `Bài KT ${gradeConfigs.length + 1}`, weight: 1, type: 'Lý thuyết' }
                      ]);
                    }}
                    className="px-2 py-1 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-[11px] rounded-lg border border-orange-200 transition"
                  >
                    + Thêm cột điểm
                  </button>
                </div>
                <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                  {gradeConfigs.map((cfg, i) => (
                    <div key={cfg.id} className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200 text-xs">
                      <span className="w-5 text-center font-bold text-slate-400">{i + 1}</span>
                      <input
                        type="text"
                        value={cfg.name}
                        onChange={(e) => {
                          const updated = [...gradeConfigs];
                          updated[i].name = e.target.value;
                          setGradeConfigs(updated);
                        }}
                        className="flex-1 p-1 bg-white border border-slate-300 rounded font-semibold text-slate-800"
                        placeholder="Tên bài kiểm tra"
                      />
                      <select
                        value={cfg.weight}
                        onChange={(e) => {
                          const updated = [...gradeConfigs];
                          updated[i].weight = Number(e.target.value);
                          setGradeConfigs(updated);
                        }}
                        className="p-1 bg-white border border-slate-300 rounded font-bold text-orange-700"
                      >
                        <option value={1}>HS 1</option>
                        <option value={2}>HS 2</option>
                        <option value={3}>HS 3</option>
                      </select>
                      {gradeConfigs.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setGradeConfigs(gradeConfigs.filter((_, idx) => idx !== i));
                          }}
                          className="p-1 text-slate-400 hover:text-red-600 rounded"
                          title="Xóa cột"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreatingNew(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-700 hover:to-orange-600 text-white font-bold text-xs rounded-xl shadow-md"
                >
                  {editingSubject ? 'Lưu cập nhật' : 'Tạo Môn học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

        </div>
      )}

      {/* Modal Tìm & Nạp Môn học từ Ngân hàng Ngành */}
      {currentClass && (
        <ImportMasterSubjectModal
          isOpen={isImportMasterModalOpen}
          onClose={() => setIsImportMasterModalOpen(false)}
          targetClass={currentClass}
          existingClassSubjects={classSubjects}
          masterSubjects={masterSubjects}
          majors={majors}
          onImportSubjects={handleImportSubjectsFromMaster}
        />
      )}

    </div>
  );
};
