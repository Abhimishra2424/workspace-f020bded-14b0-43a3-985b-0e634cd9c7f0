import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireAuth, requireAdmin } from '@/lib/middleware';

const roleSchema = z.object({
  name: z.string().min(2, 'Role name must be at least 2 characters'),
  description: z.string().optional(),
  permissions: z.array(z.string()).optional(),
});

// GET /api/roles - Get all roles
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    requireAdmin(user);

    const roles = await db.role.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { users: true },
        },
      },
    });

    // Parse permissions for each role
    const rolesWithParsedPermissions = roles.map(role => ({
      ...role,
      permissions: role.permissions ? JSON.parse(role.permissions) : [],
    }));

    return NextResponse.json(rolesWithParsedPermissions);
  } catch (error) {
    console.error('Get roles error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to fetch roles' },
      { status: 500 }
    );
  }
}

// POST /api/roles - Create new role
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    requireAdmin(user);

    const body = await request.json();
    const { name, description, permissions } = roleSchema.parse(body);

    // Check if role already exists
    const existingRole = await db.role.findUnique({
      where: { name },
    });

    if (existingRole) {
      return NextResponse.json(
        { error: 'Role with this name already exists' },
        { status: 400 }
      );
    }

    // Create role
    const role = await db.role.create({
      data: {
        name,
        description,
        permissions: permissions ? JSON.stringify(permissions) : null,
      },
    });

    // Log activity
    await db.activityHistory.create({
      data: {
        action: 'CREATE_ROLE',
        entityType: 'role',
        entityId: role.id,
        description: `Role ${role.name} created by ${user.name || user.email}`,
        userId: user.id,
      },
    });

    const roleWithParsedPermissions = {
      ...role,
      permissions: role.permissions ? JSON.parse(role.permissions) : [],
    };

    return NextResponse.json(roleWithParsedPermissions, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Create role error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create role' },
      { status: 500 }
    );
  }
}