import { prisma } from '../lib/prisma';
import { ApiError, formatDoc } from '../utils';

export const studentService = {
  // Get student profile
  async getMyProfile(userId: string) {
    const student = await prisma.student.findUnique({
      where: { userId },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        department: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true, totalSemesters: true } },
      },
    });

    if (!student) throw ApiError.notFound('Student profile not found');
    return formatDoc(student);
  },

  // Get attendance summary
  async getMyAttendance(userId: string) {
    const student = await prisma.student.findUnique({
      where: { userId },
    });
    if (!student) throw ApiError.notFound('Student profile not found');

    // Get all assignments for this student's class
    const assignments = await prisma.teachingAssignment.findMany({
      where: {
        courseId: student.courseId,
        semester: student.semester,
        section: student.section,
      },
      include: {
        subject: { select: { id: true, name: true, code: true } },
      },
    });

    // Get attendance summary for each subject
    const attendancePromises = assignments.map(async (assignment) => {
      const records = await prisma.attendance.findMany({
        where: {
          assignmentId: assignment.id,
          studentId: student.id,
        },
        orderBy: { date: 'desc' },
      });

      const total = records.length;
      const present = records.filter(
        (r) => r.status === 'present' || r.status === 'od'
      ).length;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

      return {
        subject: formatDoc(assignment.subject),
        total,
        present,
        absent: total - present,
        percentage,
        records: formatDoc(records.slice(0, 10)), // Last 10 records
      };
    });

    return Promise.all(attendancePromises);
  },

  // Get marks
  async getMyMarks(userId: string) {
    const student = await prisma.student.findUnique({
      where: { userId },
    });
    if (!student) throw ApiError.notFound('Student profile not found');

    // Get all assignments for this student's class
    const assignments = await prisma.teachingAssignment.findMany({
      where: {
        courseId: student.courseId,
        semester: student.semester,
        section: student.section,
      },
      include: {
        subject: { select: { id: true, name: true, code: true } },
      },
    });

    // Get marks for each subject
    const marksPromises = assignments.map(async (assignment) => {
      const components = await prisma.markComponent.findMany({
        where: { assignmentId: assignment.id },
      });
      const componentIds = components.map((c) => c.id);

      const marks = await prisma.mark.findMany({
        where: {
          componentId: { in: componentIds },
          studentId: student.id,
        },
        include: {
          component: { select: { id: true, name: true, maxMarks: true, type: true } },
        },
      });

      const totalMax = components.reduce((sum, c) => sum + c.maxMarks, 0);
      const totalObtained = marks.reduce((sum, m) => sum + m.marksObtained, 0);
      const percentage = totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;

      return {
        subject: formatDoc(assignment.subject),
        components: components.map((c) => {
          const mark = marks.find((m) => m.componentId === c.id);
          return {
            _id: c.id,
            id: c.id,
            name: c.name,
            maxMarks: c.maxMarks,
            type: c.type,
            marksObtained: mark?.marksObtained ?? null,
            remarks: mark?.remarks ?? '',
          };
        }),
        totalMax,
        totalObtained,
        percentage,
      };
    });

    return Promise.all(marksPromises);
  },

  // Get study materials
  async getMyMaterials(userId: string) {
    const student = await prisma.student.findUnique({
      where: { userId },
    });
    if (!student) throw ApiError.notFound('Student profile not found');

    // Get subjects for this student's class
    const assignments = await prisma.teachingAssignment.findMany({
      where: {
        courseId: student.courseId,
        semester: student.semester,
        section: student.section,
      },
      select: { subjectId: true },
    });
    const subjectIds = assignments.map((a) => a.subjectId);

    // Get materials for these subjects
    const materials = await prisma.material.findMany({
      where: { subjectId: { in: subjectIds } },
      include: {
        subject: { select: { id: true, name: true, code: true } },
        uploadedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return formatDoc(materials);
  },
};
