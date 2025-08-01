import { db } from './db';

async function seedRoles() {
  try {
    // Create default roles
    const roles = [
      {
        name: 'ADMIN',
        description: 'Administrator with full access',
        permissions: JSON.stringify([
          'read:projects',
          'create:projects',
          'update:projects',
          'delete:projects',
          'read:tasks',
          'create:tasks',
          'update:tasks',
          'delete:tasks',
          'read:users',
          'create:users',
          'update:users',
          'delete:users',
          'read:roles',
          'create:roles',
          'update:roles',
          'delete:roles',
          'read:analytics',
          'manage:team',
          'manage:settings'
        ]),
      },
      {
        name: 'PROJECT_MANAGER',
        description: 'Project manager with project management access',
        permissions: JSON.stringify([
          'read:projects',
          'create:projects',
          'update:projects',
          'read:tasks',
          'create:tasks',
          'update:tasks',
          'delete:tasks',
          'read:users',
          'read:analytics',
          'manage:team'
        ]),
      },
      {
        name: 'USER',
        description: 'Regular user with basic access',
        permissions: JSON.stringify([
          'read:projects',
          'create:tasks',
          'update:own:tasks',
          'read:tasks'
        ]),
      },
    ];

    for (const role of roles) {
      await db.role.upsert({
        where: { name: role.name },
        update: role,
        create: role,
      });
    }

    console.log('Roles seeded successfully');
  } catch (error) {
    console.error('Error seeding roles:', error);
    throw error;
  }
}

async function createAdminUser() {
  try {
    // Check if admin user already exists
    const existingAdmin = await db.user.findFirst({
      where: {
        email: 'admin@example.com',
      },
    });

    if (existingAdmin) {
      console.log('Admin user already exists');
      return;
    }

    // Get admin role
    const adminRole = await db.role.findUnique({
      where: { name: 'ADMIN' },
    });

    if (!adminRole) {
      throw new Error('Admin role not found');
    }

    // Create admin user
    const { hashPassword } = await import('./auth');
    const hashedPassword = await hashPassword('admin123');

    const adminUser = await db.user.create({
      data: {
        email: 'admin@example.com',
        name: 'Administrator',
        password: hashedPassword,
        roleId: adminRole.id,
        emailVerified: true,
      },
      include: {
        role: true,
      },
    });

    console.log('Admin user created successfully:', adminUser.email);
  } catch (error) {
    console.error('Error creating admin user:', error);
    throw error;
  }
}

export async function seedDatabase() {
  try {
    await seedRoles();
    await createAdminUser();
    console.log('Database seeded successfully');
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

// Run seed if this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('Seed completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seed failed:', error);
      process.exit(1);
    });
}