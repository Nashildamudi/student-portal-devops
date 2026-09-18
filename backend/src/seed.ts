import bcrypt from 'bcryptjs';
import { prisma } from './lib/prisma';

const seedData = async () => {
  try {
    await prisma.$connect();
    console.log('Clearing existing data...');

    // Delete child records first to respect foreign key constraints
    await prisma.mark.deleteMany();
    await prisma.markComponent.deleteMany();
    await prisma.attendance.deleteMany();
    await prisma.material.deleteMany();
    await prisma.teachingAssignment.deleteMany();
    await prisma.student.deleteMany();
    await prisma.faculty.deleteMany();
    await prisma.subject.deleteMany();
    await prisma.course.deleteMany();
    await prisma.department.deleteMany();
    await prisma.user.deleteMany();

    console.log('Creating departments...');
    const cseDept = await prisma.department.create({
      data: { name: 'Computer Science & Engineering', code: 'CSE' },
    });
    const eceDept = await prisma.department.create({
      data: { name: 'Electronics & Communication Engineering', code: 'ECE' },
    });
    await prisma.department.create({
      data: { name: 'Mechanical Engineering', code: 'MECH' },
    });

    console.log('Creating courses...');
    const btechCSE = await prisma.course.create({
      data: { name: 'B.Tech Computer Science', code: 'BTCS', departmentId: cseDept.id, totalSemesters: 8 },
    });
    const btechECE = await prisma.course.create({
      data: { name: 'B.Tech Electronics', code: 'BTEC', departmentId: eceDept.id, totalSemesters: 8 },
    });
    await prisma.course.create({
      data: { name: 'M.Tech Computer Science', code: 'MTCS', departmentId: cseDept.id, totalSemesters: 4 },
    });

    console.log('Creating subjects...');
    const dsSubject = await prisma.subject.create({
      data: { name: 'Data Structures', code: 'CS201', courseId: btechCSE.id, semester: 3, credits: 4 },
    });
    await prisma.subject.create({
      data: { name: 'Algorithms', code: 'CS301', courseId: btechCSE.id, semester: 4, credits: 4 },
    });
    await prisma.subject.create({
      data: { name: 'Database Systems', code: 'CS302', courseId: btechCSE.id, semester: 4, credits: 3 },
    });
    const osSubject = await prisma.subject.create({
      data: { name: 'Operating Systems', code: 'CS401', courseId: btechCSE.id, semester: 5, credits: 4 },
    });
    const cnSubject = await prisma.subject.create({
      data: { name: 'Computer Networks', code: 'CS402', courseId: btechCSE.id, semester: 5, credits: 3 },
    });
    await prisma.subject.create({
      data: { name: 'Digital Electronics', code: 'EC201', courseId: btechECE.id, semester: 3, credits: 4 },
    });
    await prisma.subject.create({
      data: { name: 'Signal Processing', code: 'EC301', courseId: btechECE.id, semester: 4, credits: 4 },
    });

    console.log('Creating admin user...');
    const adminPassword = await bcrypt.hash('Admin@123', 12);
    await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@portal.com',
        password: adminPassword,
        role: 'admin',
      },
    });

    console.log('Creating faculty users...');
    const facultyPassword = await bcrypt.hash('Faculty@123', 12);
    const facultyUser1 = await prisma.user.create({
      data: {
        name: 'Dr. Rajesh Kumar',
        email: 'rajesh.kumar@portal.com',
        password: facultyPassword,
        phone: '9876543210',
        role: 'faculty',
      },
    });

    const facultyUser2 = await prisma.user.create({
      data: {
        name: 'Dr. Priya Sharma',
        email: 'priya.sharma@portal.com',
        password: facultyPassword,
        phone: '9876543211',
        role: 'faculty',
      },
    });

    await prisma.faculty.create({
      data: {
        userId: facultyUser1.id,
        departmentId: cseDept.id,
        employeeId: 'FAC001',
        designation: 'Associate Professor',
        specialization: 'Data Science',
      },
    });

    await prisma.faculty.create({
      data: {
        userId: facultyUser2.id,
        departmentId: cseDept.id,
        employeeId: 'FAC002',
        designation: 'Assistant Professor',
        specialization: 'Machine Learning',
      },
    });

    console.log('Creating student users...');
    const studentPassword = await bcrypt.hash('Student@123', 12);
    const studentUser1 = await prisma.user.create({
      data: {
        name: 'Amit Singh',
        email: 'amit.singh@portal.com',
        password: studentPassword,
        phone: '9876543220',
        role: 'student',
      },
    });

    const studentUser2 = await prisma.user.create({
      data: {
        name: 'Sneha Patel',
        email: 'sneha.patel@portal.com',
        password: studentPassword,
        phone: '9876543221',
        role: 'student',
      },
    });

    const studentUser3 = await prisma.user.create({
      data: {
        name: 'Rahul Verma',
        email: 'rahul.verma@portal.com',
        password: studentPassword,
        phone: '9876543222',
        role: 'student',
      },
    });

    await prisma.student.createMany({
      data: [
        {
          userId: studentUser1.id,
          departmentId: cseDept.id,
          courseId: btechCSE.id,
          rollNumber: 'CSE2024001',
          semester: 5,
          section: 'A',
          academicYear: '2024-25',
        },
        {
          userId: studentUser2.id,
          departmentId: cseDept.id,
          courseId: btechCSE.id,
          rollNumber: 'CSE2024002',
          semester: 5,
          section: 'A',
          academicYear: '2024-25',
        },
        {
          userId: studentUser3.id,
          departmentId: cseDept.id,
          courseId: btechCSE.id,
          rollNumber: 'CSE2024003',
          semester: 5,
          section: 'A',
          academicYear: '2024-25',
        },
      ],
    });

    console.log('Creating teaching assignments...');
    await prisma.teachingAssignment.createMany({
      data: [
        {
          facultyId: facultyUser1.id,
          subjectId: osSubject.id,
          departmentId: cseDept.id,
          courseId: btechCSE.id,
          semester: 5,
          section: 'A',
          academicYear: '2024-25',
        },
        {
          facultyId: facultyUser1.id,
          subjectId: cnSubject.id,
          departmentId: cseDept.id,
          courseId: btechCSE.id,
          semester: 5,
          section: 'A',
          academicYear: '2024-25',
        },
        {
          facultyId: facultyUser2.id,
          subjectId: dsSubject.id,
          departmentId: cseDept.id,
          courseId: btechCSE.id,
          semester: 3,
          section: 'A',
          academicYear: '2024-25',
        },
      ],
    });

    console.log('\n========================================');
    console.log('Database seeded successfully!');
    console.log('========================================\n');
    console.log('Test Credentials:');
    console.log('----------------------------------------');
    console.log('Admin:   admin@portal.com / Admin@123');
    console.log('Faculty: rajesh.kumar@portal.com / Faculty@123');
    console.log('Faculty: priya.sharma@portal.com / Faculty@123');
    console.log('Student: amit.singh@portal.com / Student@123');
    console.log('Student: sneha.patel@portal.com / Student@123');
    console.log('Student: rahul.verma@portal.com / Student@123');
    console.log('----------------------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
};

seedData();
