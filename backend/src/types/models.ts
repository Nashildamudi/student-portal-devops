// ─── Re-export Prisma enum types ──────────────────────────────────────────────
export type { UserRole, AttendanceStatus, MarkComponentType } from '@prisma/client';

// ─── Convenience aliases used across the app ─────────────────────────────────
export type AttendanceSession = 'morning' | 'afternoon' | 'session1' | 'session2' | 'session3';

// ─── Plain domain interfaces (no Mongoose Document) ──────────────────────────

export interface IUser {
  id: string;
  _id?: string;
  name: string;
  email: string;
  password: string;
  phone?: string | null;
  role: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserMethods {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface IDepartment {
  id: string;
  name: string;
  code: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICourse {
  id: string;
  name: string;
  code: string;
  departmentId: string;
  totalSemesters: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISubject {
  id: string;
  name: string;
  code: string;
  courseId: string;
  semester: number;
  credits: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IStudent {
  id: string;
  userId: string;
  departmentId: string;
  courseId: string;
  rollNumber: string;
  semester: number;
  section: string;
  academicYear: string;
  admissionDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IFaculty {
  id: string;
  userId: string;
  departmentId: string;
  employeeId: string;
  designation: string;
  specialization?: string | null;
  joiningDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITeachingAssignment {
  id: string;
  facultyId: string;
  subjectId: string;
  departmentId: string;
  courseId: string;
  semester: number;
  section: string;
  academicYear: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAttendance {
  id: string;
  assignmentId: string;
  studentId: string;
  date: Date;
  session: string;
  status: string;
  recordedById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMarkComponent {
  id: string;
  assignmentId: string;
  name: string;
  maxMarks: number;
  type: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMark {
  id: string;
  componentId: string;
  studentId: string;
  marksObtained: number;
  remarks?: string | null;
  recordedById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMaterial {
  id: string;
  title: string;
  filename: string;
  filepath: string;
  subjectId: string;
  uploadedById: string;
  createdAt: Date;
  updatedAt: Date;
}
