import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { ApiError, formatDoc } from '../utils';

export const adminService = {
  // Stats
  async getDashboardStats() {
    const [students, faculty, departments, courses, subjects, assignments] = await Promise.all([
      prisma.student.count(),
      prisma.faculty.count(),
      prisma.department.count(),
      prisma.course.count(),
      prisma.subject.count(),
      prisma.teachingAssignment.count(),
    ]);

    return { students, faculty, departments, courses, subjects, assignments };
  },

  // Department CRUD
  async createDepartment(data: { name: string; code: string }) {
    const existing = await prisma.department.findUnique({
      where: { code: data.code.toUpperCase() },
    });
    if (existing) {
      throw ApiError.conflict('Department code already exists');
    }
    const dept = await prisma.department.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
      },
    });
    return formatDoc(dept);
  },

  async getDepartments() {
    const departments = await prisma.department.findMany({
      orderBy: { name: 'asc' },
    });
    return formatDoc(departments);
  },

  async getDepartmentById(id: string) {
    const dept = await prisma.department.findUnique({
      where: { id },
    });
    if (!dept) throw ApiError.notFound('Department not found');
    return formatDoc(dept);
  },

  async updateDepartment(id: string, data: { name?: string; code?: string }) {
    const dept = await prisma.department.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.code && { code: data.code.toUpperCase() }),
      },
    });
    return formatDoc(dept);
  },

  async deleteDepartment(id: string) {
    const courseCount = await prisma.course.count({
      where: { departmentId: id },
    });
    if (courseCount > 0) {
      throw ApiError.badRequest('Cannot delete department with existing courses');
    }
    const dept = await prisma.department.delete({
      where: { id },
    });
    return formatDoc(dept);
  },

  // Course CRUD
  async createCourse(data: { name: string; code: string; departmentId: string; totalSemesters?: number }) {
    const existing = await prisma.course.findUnique({
      where: { code: data.code.toUpperCase() },
    });
    if (existing) {
      throw ApiError.conflict('Course code already exists');
    }
    const dept = await prisma.department.findUnique({
      where: { id: data.departmentId },
    });
    if (!dept) throw ApiError.notFound('Department not found');

    const course = await prisma.course.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        departmentId: data.departmentId,
        totalSemesters: data.totalSemesters || 8,
      },
      include: {
        department: { select: { id: true, name: true, code: true } },
      },
    });
    return formatDoc(course);
  },

  async getCourses(departmentId?: string) {
    const courses = await prisma.course.findMany({
      where: departmentId ? { departmentId } : {},
      include: {
        department: { select: { id: true, name: true, code: true } },
      },
      orderBy: { name: 'asc' },
    });
    return formatDoc(courses);
  },

  async getCourseById(id: string) {
    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        department: { select: { id: true, name: true, code: true } },
      },
    });
    if (!course) throw ApiError.notFound('Course not found');
    return formatDoc(course);
  },

  async updateCourse(id: string, data: { name?: string; code?: string; departmentId?: string; totalSemesters?: number }) {
    const course = await prisma.course.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.code && { code: data.code.toUpperCase() }),
        ...(data.departmentId && { departmentId: data.departmentId }),
        ...(data.totalSemesters && { totalSemesters: data.totalSemesters }),
      },
      include: {
        department: { select: { id: true, name: true, code: true } },
      },
    });
    return formatDoc(course);
  },

  async deleteCourse(id: string) {
    const subjectCount = await prisma.subject.count({
      where: { courseId: id },
    });
    if (subjectCount > 0) {
      throw ApiError.badRequest('Cannot delete course with existing subjects');
    }
    const course = await prisma.course.delete({
      where: { id },
    });
    return formatDoc(course);
  },

  // Subject CRUD
  async createSubject(data: { name: string; code: string; courseId: string; semester: number; credits?: number }) {
    const course = await prisma.course.findUnique({
      where: { id: data.courseId },
    });
    if (!course) throw ApiError.notFound('Course not found');
    if (data.semester > course.totalSemesters) {
      throw ApiError.badRequest(`Semester cannot exceed ${course.totalSemesters}`);
    }

    const subject = await prisma.subject.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        courseId: data.courseId,
        semester: data.semester,
        credits: data.credits || 3,
      },
      include: {
        course: { select: { id: true, name: true, code: true } },
      },
    });
    return formatDoc(subject);
  },

  async getSubjects(courseId?: string, semester?: number) {
    const where: { courseId?: string; semester?: number } = {};
    if (courseId) where.courseId = courseId;
    if (semester) where.semester = semester;

    const subjects = await prisma.subject.findMany({
      where,
      include: {
        course: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ semester: 'asc' }, { name: 'asc' }],
    });
    return formatDoc(subjects);
  },

  async getSubjectById(id: string) {
    const subject = await prisma.subject.findUnique({
      where: { id },
      include: {
        course: { select: { id: true, name: true, code: true } },
      },
    });
    if (!subject) throw ApiError.notFound('Subject not found');
    return formatDoc(subject);
  },

  async updateSubject(id: string, data: { name?: string; code?: string; courseId?: string; semester?: number; credits?: number }) {
    const subject = await prisma.subject.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.code && { code: data.code.toUpperCase() }),
        ...(data.courseId && { courseId: data.courseId }),
        ...(data.semester !== undefined && { semester: data.semester }),
        ...(data.credits !== undefined && { credits: data.credits }),
      },
      include: {
        course: { select: { id: true, name: true, code: true } },
      },
    });
    return formatDoc(subject);
  },

  async deleteSubject(id: string) {
    const assignmentCount = await prisma.teachingAssignment.count({
      where: { subjectId: id },
    });
    if (assignmentCount > 0) {
      throw ApiError.badRequest('Cannot delete subject with existing teaching assignments');
    }
    const subject = await prisma.subject.delete({
      where: { id },
    });
    return formatDoc(subject);
  },

  // Student Registration (with transaction)
  async registerStudent(data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    departmentId: string;
    courseId: string;
    rollNumber: string;
    semester: number;
    section: string;
    academicYear: string;
  }) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });
    if (existingUser) {
      throw ApiError.conflict('Email already registered');
    }

    const existingStudent = await prisma.student.findUnique({
      where: { rollNumber: data.rollNumber.toUpperCase() },
    });
    if (existingStudent) {
      throw ApiError.conflict('Roll number already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name,
          email: data.email.toLowerCase(),
          password: hashedPassword,
          phone: data.phone,
          role: 'student',
        },
      });

      const student = await tx.student.create({
        data: {
          userId: user.id,
          departmentId: data.departmentId,
          courseId: data.courseId,
          rollNumber: data.rollNumber.toUpperCase(),
          semester: data.semester,
          section: data.section.toUpperCase(),
          academicYear: data.academicYear,
        },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
          department: { select: { id: true, name: true, code: true } },
          course: { select: { id: true, name: true, code: true } },
        },
      });

      const { password: _, ...userWithoutPassword } = user;
      return {
        user: userWithoutPassword,
        student,
      };
    });

    return formatDoc(result);
  },

  async getStudents(filters?: { courseId?: string; semester?: number; section?: string }) {
    const where: { courseId?: string; semester?: number; section?: string } = {};
    if (filters?.courseId) where.courseId = filters.courseId;
    if (filters?.semester) where.semester = filters.semester;
    if (filters?.section) where.section = filters.section.toUpperCase();

    const students = await prisma.student.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
        department: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true } },
      },
      orderBy: { rollNumber: 'asc' },
    });
    return formatDoc(students);
  },

  async getStudentById(id: string) {
    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
        department: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true } },
      },
    });
    if (!student) throw ApiError.notFound('Student not found');
    return formatDoc(student);
  },

  async updateStudent(id: string, data: {
    name?: string;
    phone?: string;
    departmentId?: string;
    courseId?: string;
    semester?: number;
    section?: string;
    academicYear?: string;
  }) {
    const student = await prisma.student.findUnique({
      where: { id },
    });
    if (!student) throw ApiError.notFound('Student not found');

    if (data.name || data.phone !== undefined) {
      await prisma.user.update({
        where: { id: student.userId },
        data: {
          ...(data.name && { name: data.name }),
          ...(data.phone !== undefined && { phone: data.phone }),
        },
      });
    }

    const updated = await prisma.student.update({
      where: { id },
      data: {
        ...(data.departmentId && { departmentId: data.departmentId }),
        ...(data.courseId && { courseId: data.courseId }),
        ...(data.semester !== undefined && { semester: data.semester }),
        ...(data.section && { section: data.section.toUpperCase() }),
        ...(data.academicYear && { academicYear: data.academicYear }),
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
        department: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true } },
      },
    });

    return formatDoc(updated);
  },

  async deleteStudent(id: string) {
    const student = await prisma.student.findUnique({
      where: { id },
    });
    if (!student) throw ApiError.notFound('Student not found');

    await prisma.user.delete({
      where: { id: student.userId },
    });

    return { message: 'Student deleted successfully' };
  },

  // Faculty Registration (with transaction)
  async registerFaculty(data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    departmentId: string;
    employeeId: string;
    designation: string;
    specialization?: string;
  }) {
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() },
    });
    if (existingUser) {
      throw ApiError.conflict('Email already registered');
    }

    const existingFaculty = await prisma.faculty.findUnique({
      where: { employeeId: data.employeeId.toUpperCase() },
    });
    if (existingFaculty) {
      throw ApiError.conflict('Employee ID already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name,
          email: data.email.toLowerCase(),
          password: hashedPassword,
          phone: data.phone,
          role: 'faculty',
        },
      });

      const faculty = await tx.faculty.create({
        data: {
          userId: user.id,
          departmentId: data.departmentId,
          employeeId: data.employeeId.toUpperCase(),
          designation: data.designation,
          specialization: data.specialization,
        },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
          department: { select: { id: true, name: true, code: true } },
        },
      });

      const { password: _, ...userWithoutPassword } = user;
      return {
        user: userWithoutPassword,
        faculty,
      };
    });

    return formatDoc(result);
  },

  async getFacultyList(departmentId?: string) {
    const faculty = await prisma.faculty.findMany({
      where: departmentId ? { departmentId } : {},
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
        department: { select: { id: true, name: true, code: true } },
      },
      orderBy: { employeeId: 'asc' },
    });
    return formatDoc(faculty);
  },

  async getFacultyById(id: string) {
    const faculty = await prisma.faculty.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
        department: { select: { id: true, name: true, code: true } },
      },
    });
    if (!faculty) throw ApiError.notFound('Faculty not found');
    return formatDoc(faculty);
  },

  async updateFaculty(id: string, data: {
    name?: string;
    phone?: string;
    departmentId?: string;
    designation?: string;
    specialization?: string;
  }) {
    const faculty = await prisma.faculty.findUnique({
      where: { id },
    });
    if (!faculty) throw ApiError.notFound('Faculty not found');

    if (data.name || data.phone !== undefined) {
      await prisma.user.update({
        where: { id: faculty.userId },
        data: {
          ...(data.name && { name: data.name }),
          ...(data.phone !== undefined && { phone: data.phone }),
        },
      });
    }

    const updated = await prisma.faculty.update({
      where: { id },
      data: {
        ...(data.departmentId && { departmentId: data.departmentId }),
        ...(data.designation && { designation: data.designation }),
        ...(data.specialization !== undefined && { specialization: data.specialization }),
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, isActive: true } },
        department: { select: { id: true, name: true, code: true } },
      },
    });

    return formatDoc(updated);
  },

  async deleteFaculty(id: string) {
    const faculty = await prisma.faculty.findUnique({
      where: { id },
    });
    if (!faculty) throw ApiError.notFound('Faculty not found');

    const assignmentCount = await prisma.teachingAssignment.count({
      where: { facultyId: faculty.userId },
    });
    if (assignmentCount > 0) {
      throw ApiError.badRequest('Cannot delete faculty with existing teaching assignments');
    }

    await prisma.user.delete({
      where: { id: faculty.userId },
    });

    return { message: 'Faculty deleted successfully' };
  },

  // Teaching Assignment CRUD
  async createTeachingAssignment(data: {
    facultyId: string;
    subjectId: string;
    departmentId: string;
    courseId: string;
    semester: number;
    section: string;
    academicYear: string;
  }) {
    const faculty = await prisma.user.findFirst({
      where: { id: data.facultyId, role: 'faculty' },
    });
    if (!faculty) throw ApiError.notFound('Faculty not found');

    const subject = await prisma.subject.findUnique({
      where: { id: data.subjectId },
    });
    if (!subject) throw ApiError.notFound('Subject not found');

    const assignment = await prisma.teachingAssignment.create({
      data: {
        facultyId: data.facultyId,
        subjectId: data.subjectId,
        departmentId: data.departmentId,
        courseId: data.courseId,
        semester: data.semester,
        section: data.section.toUpperCase(),
        academicYear: data.academicYear,
      },
      include: {
        faculty: { select: { id: true, name: true, email: true } },
        subject: { select: { id: true, name: true, code: true } },
        department: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true } },
      },
    });

    return formatDoc(assignment);
  },

  async getTeachingAssignments(filters?: { facultyId?: string; courseId?: string; semester?: number; academicYear?: string }) {
    const where: { facultyId?: string; courseId?: string; semester?: number; academicYear?: string } = {};
    if (filters?.facultyId) where.facultyId = filters.facultyId;
    if (filters?.courseId) where.courseId = filters.courseId;
    if (filters?.semester) where.semester = filters.semester;
    if (filters?.academicYear) where.academicYear = filters.academicYear;

    const assignments = await prisma.teachingAssignment.findMany({
      where,
      include: {
        faculty: { select: { id: true, name: true, email: true } },
        subject: { select: { id: true, name: true, code: true } },
        department: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ academicYear: 'desc' }, { semester: 'asc' }],
    });

    return formatDoc(assignments);
  },

  async getTeachingAssignmentById(id: string) {
    const assignment = await prisma.teachingAssignment.findUnique({
      where: { id },
      include: {
        faculty: { select: { id: true, name: true, email: true } },
        subject: { select: { id: true, name: true, code: true } },
        department: { select: { id: true, name: true, code: true } },
        course: { select: { id: true, name: true, code: true } },
      },
    });
    if (!assignment) throw ApiError.notFound('Teaching assignment not found');
    return formatDoc(assignment);
  },

  async deleteTeachingAssignment(id: string) {
    const assignment = await prisma.teachingAssignment.delete({
      where: { id },
    });
    return formatDoc(assignment);
  },

  // Users management
  async getUsers(role?: string) {
    const users = await prisma.user.findMany({
      where: role ? { role: role as any } : {},
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return formatDoc(users);
  },

  async toggleUserStatus(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
    });
    if (!user) throw ApiError.notFound('User not found');

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: !user.isActive },
    });

    const { password: _, ...userWithoutPassword } = updated;
    return formatDoc(userWithoutPassword);
  },
};
