import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireAuth, requireAdmin } from '@/lib/middleware';

const updateRoleSchema = z.object({
  name: z.string().min(2, 'Role name must be at least 2 characters').optional(),
  description: z.string().optional(),
  permissions: z.array(z.string()).optional(),
});

interface RouteParams {
  params: { id: string };
}

// GET /api/roles/[id] - Get single role
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(request);
    requireAdmin(user);

    const role = await db.role.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: { users: true },
        },
      },
    });

    if (!role) {
      return NextResponse.json(
        { error: 'Role not found' },
        { status: 404 }
      );
    }

    const roleWithParsedPermissions = {
      ...role,
      permissions: role.permissions ? JSON.parse(role.permissions) : [],
    };

    return NextResponse.json(roleWithParsedPermissions);
  } catch (error) {
    console.error('Get role error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to fetch role' },
      { status: 500 }
    );
  }
}

// PUT /api/roles/[id] - Update role
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(request);
    requireAdmin(user);

    const body = await request.json();
    const { name, description, permissions } = updateRoleSchema.parse(body);

    // Check if role exists
    const existingRole = await db.role.findUnique({
      where: { id: params.id },
    });

    if (!existingRole) {
      return NextResponse.json(
        { error: 'Role not found' },
        { status: 404 }
      );
    }

    // Check if new name conflicts with existing role
    if (name && name !== existingRole.name) {
      const nameConflict = await db.role.findUnique({
        where: { name },
      });

      if (nameConflict) {
        return NextResponse.json(
          { error: 'Role with this name already exists' },
          { status: 400 }
        );
      }
    }

    // Update role
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (permissions !== undefined) updateData.permissions = JSON.stringify(permissions);

    const updatedRole = await db.role.update({
      where: { id: params.id },
      data: updateData,
    });

    // Log activity
    await db.activityHistory.create({
      data: {
        action: 'UPDATE_ROLE',
        entityType: 'role',
        entityId: updatedRole.id,
        description: `Role ${updatedRole.name} updated by ${user.name || user.email}`,
        userId: user.id,
      },
    });

    const roleWithParsedPermissions = {
      ...updatedRole,
      permissions: updatedRole.permissions ? JSON.parse(updatedRole.permissions) : [],
    };

    return NextResponse.json(roleWithParsedPermissions);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Update role error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to update role' },
      { status: 500 }
    );
  }
}

// DELETE /api/roles/[id] - Delete role
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(request);
    requireAdmin(user);

    // Check if role exists
    const role = await db.role.findUnique({
      where: { id: params.id },
      include: {
        _count: {
          select: { users: true },
        },
      },
    });

    if (!role) {
      return NextResponse.json(
        { error: 'Role not found' },
        { status: 404 }
      );
    }

    // Check if role has users
    if (role._count.users > 0) {
      return NextResponse.json(
        { error: 'Cannot delete role with assigned users' },
        { status: 400 }
      );
    }

    // Delete role
    await db.role.delete({
      where: { id: params.id },
    });

    // Log activity
    await db.activityHistory.create({
      data: {
        action: 'DELETE_ROLE',
        entityType: 'role',
        entityId: params.id,
        description: `Role ${role.name} deleted by ${user.name || user.email}`,
        userId: user.id,
      },
    });

    return NextResponse.json({ message: 'Role deleted successfully' });
  } catch (error) {
    console.error('Delete role error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to delete role' },
      { status: 500 }
    );
  }
}