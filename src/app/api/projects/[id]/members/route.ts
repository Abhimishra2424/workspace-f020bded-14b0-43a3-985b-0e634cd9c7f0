import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/middleware';

const addMemberSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['owner', 'admin', 'member']).optional().default('member'),
});

interface RouteParams {
  params: { id: string };
}

// GET /api/projects/[id]/members - Get project members
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(request);
    requirePermission(user, 'read:projects');

    const project = await db.project.findUnique({
      where: { id: params.id },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                avatar: true,
                role: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Check if user has access to this project
    if (!user.role.name.includes('ADMIN') && !user.role.name.includes('PROJECT_MANAGER')) {
      const isMember = project.members.some(member => member.userId === user.id);
      if (!isMember) {
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 }
        );
      }
    }

    return NextResponse.json(project.members);
  } catch (error) {
    console.error('Get project members error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to fetch project members' },
      { status: 500 }
    );
  }
}

// POST /api/projects/[id]/members - Add member to project
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(request);
    requirePermission(user, 'manage:team');

    const body = await request.json();
    const { email, role } = addMemberSchema.parse(body);

    // Check if project exists and user has access
    const project = await db.project.findUnique({
      where: { id: params.id },
      include: {
        members: {
          where: {
            userId: user.id,
          },
        },
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Check if user has permission to add members
    if (!user.role.name.includes('ADMIN')) {
      const isProjectAdmin = project.members.some(member => 
        member.userId === user.id && (member.role === 'owner' || member.role === 'admin')
      );
      if (!isProjectAdmin) {
        return NextResponse.json(
          { error: 'Only project owners, admins, or system admins can add members' },
          { status: 403 }
        );
      }
    }

    // Find user by email
    const userToAdd = await db.user.findUnique({
      where: { email },
    });

    if (!userToAdd) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user is already a member
    const existingMember = await db.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: userToAdd.id,
          projectId: params.id,
        },
      },
    });

    if (existingMember) {
      return NextResponse.json(
        { error: 'User is already a member of this project' },
        { status: 400 }
      );
    }

    // Add member to project
    const member = await db.projectMember.create({
      data: {
        userId: userToAdd.id,
        projectId: params.id,
        role,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            role: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    // Log activity
    await db.activityHistory.create({
      data: {
        action: 'ADD_MEMBER',
        entityType: 'project',
        entityId: params.id,
        description: `${userToAdd.name || userToAdd.email} added to project by ${user.name || user.email}`,
        userId: user.id,
        projectId: params.id,
      },
    });

    return NextResponse.json(member, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Add project member error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to add project member' },
      { status: 500 }
    );
  }
}