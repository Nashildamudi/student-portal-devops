import { prisma } from '../lib/prisma';
import { ApiError, formatDoc } from '../utils';
import { AttendanceStatus, MarkComponentType, AttendanceSession } from '@prisma/client';

export const facultyService = {
  // Get faculty's teaching assignments
  async getMyAssignments(facultyId: string) {
    const assignments = await prisma.teachingAssignment.findMany({
      where: { facultyId },
      include: {
        subject: { select: { id: true, name: true, code: true, credits: true } },
        department: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ academicYear: 'desc' }, { semester: 'asc' }],
    });
    return formatDoc(assignments);
  },

  // Get students for an assignment
  async getStudentsForAssignment(assignmentId: string, facultyId: string) {
    const assignment = await prisma.teachingAssignment.findFirst({
      where: {
        id: assignmentId,
        facultyId,
      },
    });
    if (!assignment) throw ApiError.notFound('Assignment not found or unauthorized');

    const students = await prisma.student.findMany({
      where: {
        courseId: assignment.courseId,
        semester: assignment.semester,
        section: assignment.section,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { rollNumber: 'asc' },
    });

    return formatDoc(students);
  },

  // Attendance Operations
  async markAttendance(
    assignmentId: string,
    facultyId: string,
    date: Date,
    session: AttendanceSession,
    records: Array<{ studentId: string; status: AttendanceStatus }>
  ) {
    const assignment = await prisma.teachingAssignment.findFirst({
      where: {
        id: assignmentId,
        facultyId,
      },
    });
    if (!assignment) throw ApiError.notFound('Assignment not found or unauthorized');

    // Normalize date to YYYY-MM-DD
    const dateObj = new Date(date);
    const dateOnly = new Date(Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate()));

    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        assignmentId,
        date: dateOnly,
        session,
      },
    });
    if (existingAttendance) {
      throw ApiError.conflict('Attendance already marked for this date and session');
    }

    const attendanceRecords = records.map((record) => ({
      assignmentId,
      studentId: record.studentId,
      date: dateOnly,
      session,
      status: record.status,
      recordedById: facultyId,
    }));

    await prisma.attendance.createMany({
      data: attendanceRecords,
    });

    return { message: 'Attendance marked successfully', count: records.length };
  },

  async getAttendanceForDate(assignmentId: string, facultyId: string, date: Date, session: AttendanceSession) {
    const assignment = await prisma.teachingAssignment.findFirst({
      where: {
        id: assignmentId,
        facultyId,
      },
    });
    if (!assignment) throw ApiError.notFound('Assignment not found or unauthorized');

    const dateObj = new Date(date);
    const dateOnly = new Date(Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate()));

    const records = await prisma.attendance.findMany({
      where: {
        assignmentId,
        session,
        date: dateOnly,
      },
      include: {
        student: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    return formatDoc(records);
  },

  async getAttendanceSummary(assignmentId: string, facultyId: string) {
    const assignment = await prisma.teachingAssignment.findFirst({
      where: {
        id: assignmentId,
        facultyId,
      },
      include: {
        subject: { select: { id: true, name: true, code: true } },
      },
    });
    if (!assignment) throw ApiError.notFound('Assignment not found or unauthorized');

    const students = await prisma.student.findMany({
      where: {
        courseId: assignment.courseId,
        semester: assignment.semester,
        section: assignment.section,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    const summary = await Promise.all(
      students.map(async (student) => {
        const attendance = await prisma.attendance.findMany({
          where: {
            assignmentId,
            studentId: student.id,
          },
        });

        const total = attendance.length;
        const present = attendance.filter(
          (a) => a.status === 'present' || a.status === 'od'
        ).length;
        const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

        return {
          student: {
            _id: student.id,
            id: student.id,
            rollNumber: student.rollNumber,
            name: student.user?.name || 'Unknown',
            email: student.user?.email || '',
          },
          total,
          present,
          absent: total - present,
          percentage,
        };
      })
    );

    return { assignment: formatDoc(assignment), summary };
  },

  // Mark Component Operations
  async createMarkComponent(
    assignmentId: string,
    facultyId: string,
    data: { name: string; maxMarks: number; type: MarkComponentType }
  ) {
    const assignment = await prisma.teachingAssignment.findFirst({
      where: {
        id: assignmentId,
        facultyId,
      },
    });
    if (!assignment) throw ApiError.notFound('Assignment not found or unauthorized');

    const component = await prisma.markComponent.create({
      data: {
        assignmentId,
        name: data.name,
        maxMarks: data.maxMarks,
        type: data.type,
      },
    });

    return formatDoc(component);
  },

  async getMarkComponents(assignmentId: string, facultyId: string) {
    const assignment = await prisma.teachingAssignment.findFirst({
      where: {
        id: assignmentId,
        facultyId,
      },
    });
    if (!assignment) throw ApiError.notFound('Assignment not found or unauthorized');

    const components = await prisma.markComponent.findMany({
      where: { assignmentId },
      orderBy: { createdAt: 'asc' },
    });

    return formatDoc(components);
  },

  async deleteMarkComponent(componentId: string, facultyId: string) {
    const component = await prisma.markComponent.findUnique({
      where: { id: componentId },
    });
    if (!component) throw ApiError.notFound('Component not found');

    const assignment = await prisma.teachingAssignment.findFirst({
      where: {
        id: component.assignmentId,
        facultyId,
      },
    });
    if (!assignment) throw ApiError.forbidden('Not authorized to delete this component');

    await prisma.$transaction([
      prisma.mark.deleteMany({ where: { componentId } }),
      prisma.markComponent.delete({ where: { id: componentId } }),
    ]);

    return { message: 'Component and associated marks deleted' };
  },

  // Marks Operations
  async enterMarks(
    facultyId: string,
    entries: Array<{ componentId: string; studentId: string; marksObtained: number; remarks?: string }>
  ) {
    const componentIds = [...new Set(entries.map((e) => e.componentId))];
    const components = await prisma.markComponent.findMany({
      where: { id: { in: componentIds } },
    });

    for (const component of components) {
      const assignment = await prisma.teachingAssignment.findFirst({
        where: {
          id: component.assignmentId,
          facultyId,
        },
      });
      if (!assignment) {
        throw ApiError.forbidden('Not authorized to enter marks for some components');
      }

      const entriesForComponent = entries.filter((e) => e.componentId === component.id);
      for (const entry of entriesForComponent) {
        if (entry.marksObtained > component.maxMarks) {
          throw ApiError.badRequest(`Marks cannot exceed ${component.maxMarks} for ${component.name}`);
        }
      }
    }

    // Upsert marks in transaction
    await prisma.$transaction(
      entries.map((entry) =>
        prisma.mark.upsert({
          where: {
            componentId_studentId: {
              componentId: entry.componentId,
              studentId: entry.studentId,
            },
          },
          update: {
            marksObtained: entry.marksObtained,
            remarks: entry.remarks || '',
            recordedById: facultyId,
          },
          create: {
            componentId: entry.componentId,
            studentId: entry.studentId,
            marksObtained: entry.marksObtained,
            remarks: entry.remarks || '',
            recordedById: facultyId,
          },
        })
      )
    );

    return { message: 'Marks saved successfully', count: entries.length };
  },

  async getMarksForAssignment(assignmentId: string, facultyId: string) {
    const assignment = await prisma.teachingAssignment.findFirst({
      where: {
        id: assignmentId,
        facultyId,
      },
    });
    if (!assignment) throw ApiError.notFound('Assignment not found or unauthorized');

    const components = await prisma.markComponent.findMany({
      where: { assignmentId },
      orderBy: { createdAt: 'asc' },
    });
    const componentIds = components.map((c) => c.id);

    const marks = await prisma.mark.findMany({
      where: { componentId: { in: componentIds } },
      include: {
        student: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
        component: {
          select: { id: true, name: true, maxMarks: true, type: true },
        },
      },
    });

    return { components: formatDoc(components), marks: formatDoc(marks) };
  },

  // Materials Operations
  async uploadMaterial(
    facultyId: string,
    data: { title: string; filename: string; filepath: string; subjectId: string }
  ) {
    const assignment = await prisma.teachingAssignment.findFirst({
      where: {
        facultyId,
        subjectId: data.subjectId,
      },
    });
    if (!assignment) {
      throw ApiError.forbidden('You can only upload materials for subjects you teach');
    }

    const material = await prisma.material.create({
      data: {
        title: data.title,
        filename: data.filename,
        filepath: data.filepath,
        subjectId: data.subjectId,
        uploadedById: facultyId,
      },
    });

    return formatDoc(material);
  },

  async getMaterials(subjectId: string) {
    const materials = await prisma.material.findMany({
      where: { subjectId },
      include: {
        uploadedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return formatDoc(materials);
  },

  async deleteMaterial(materialId: string, facultyId: string) {
    const material = await prisma.material.findUnique({
      where: { id: materialId },
    });
    if (!material) throw ApiError.notFound('Material not found');

    if (material.uploadedById !== facultyId) {
      throw ApiError.forbidden('Not authorized to delete this material');
    }

    await prisma.material.delete({
      where: { id: materialId },
    });
    return { message: 'Material deleted successfully' };
  },

  // Get subjects that faculty teaches
  async getMySubjects(facultyId: string) {
    const assignments = await prisma.teachingAssignment.findMany({
      where: { facultyId },
      select: { subjectId: true },
      distinct: ['subjectId'],
    });
    const subjectIds = assignments.map((a) => a.subjectId);

    const subjects = await prisma.subject.findMany({
      where: { id: { in: subjectIds } },
      include: {
        course: { select: { id: true, name: true, code: true } },
      },
      orderBy: { name: 'asc' },
    });

    return formatDoc(subjects);
  },
};
