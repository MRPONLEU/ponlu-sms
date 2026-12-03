const normalizeTeacherName = (name) =>
  String(name || '')
    .replace(/^(លោកគ្រូ|អ្នកគ្រូ|លោកស្រី|លោក)\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const normalizeClassKey = (name) =>
  String(name || '')
    .replace(/\s+/g, '')
    .trim()
    .toLowerCase();

/**
 * Find the homeroom teacher's signature data URL for a given class or teacher name.
 * Matches by homeroomTeacher name first, then by assignedClass (id or name), then by fallback teacherName.
 */
export const findTeacherSignature = (staffList, cls, teacherName = '') => {
  if (!Array.isArray(staffList) || staffList.length === 0) return '';

  const staffWithSig = staffList.filter((s) => Boolean(s && s.signature));
  if (staffWithSig.length === 0) return '';

  const isAllClasses = cls?.id === 'all';

  if (cls && !isAllClasses) {
    const homeroomNorm = normalizeTeacherName(cls.homeroomTeacher);
    if (homeroomNorm) {
      const byHomeroom = staffWithSig.find(
        (s) => normalizeTeacherName(s.nameKh) === homeroomNorm
      );
      if (byHomeroom) return byHomeroom.signature;
    }

    const clsNameNorm = normalizeClassKey(cls.name);
    const byAssigned = staffWithSig.find((s) => {
      if (!s.assignedClass) return false;
      if (cls.id && s.assignedClass === cls.id) return true;
      const assignedNorm = normalizeClassKey(s.assignedClass);
      return Boolean(clsNameNorm && assignedNorm && assignedNorm === clsNameNorm);
    });
    if (byAssigned) return byAssigned.signature;
  }

  const fallbackNorm = normalizeTeacherName(teacherName);
  if (fallbackNorm) {
    const byFallback = staffWithSig.find(
      (s) => normalizeTeacherName(s.nameKh) === fallbackNorm
    );
    if (byFallback) return byFallback.signature;
  }

  return '';
};
