import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/middleware';

const createCommentSchema = z.object({
  content: z.string().min(1, 'Comment content is required'),
});

interface RouteParams {
  params: { id: string };
}

// GET /api/tasks/[id]/comments - Get task comments
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(request);
    requirePermission(user, 'read:tasks');

    const task = await db.task.findUnique({
      where: { id: params.id },
      include: {
        project: {
          include: {
            members: {
              where: {
                userId: user.id,
              },
            },
          },
        },
      },
    });

    if (!task) {
      return NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      );
    }

    // Check if user has access to this task's project
    if (!user.role.name.includes('ADMIN') && !user.role.name.includes('PROJECT_MANAGER')) {
      const isMember = task.project.members.length > 0;
      if (!isMember) {
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 }
        );
      }
    }

    const comments = await db.comment.findMany({
      where: { taskId: params.id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json(comments);
  } catch (error) {
    console.error('Get task comments error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to fetch task comments' },
      { status: 500 }
    );
  }
}

// POST /api/tasks/[id]/comments - Add comment to task
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(request);
    requirePermission(user, 'read:tasks');

    const body = await request.json();
    const { content } = createCommentSchema.parse(body);

    // Check if task exists and user has access
    const task = await db.task.findUnique({
      where: { id: params.id },
      include: {
        project: {
          include: {
            members: {
              where: {
                userId: user.id,
              },
            },
          },
        },
      },
    });

    if (!task) {
      return NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      );
    }

    // Check if user has access to this task's project
    if (!user.role.name.includes('ADMIN') && !user.role.name.includes('PROJECT_MANAGER')) {
      const isMember = task.project.members.length > 0;
      if (!isMember) {
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 }
        );
      }
    }

    // Create comment
    const comment = await db.comment.create({
      data: {
        content,
        taskId: params.id,
        authorId: user.id,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
    });

    // Log activity
    await db.activityHistory.create({
      data: {
        action: 'ADD_COMMENT',
        entityType: 'task',
        entityId: params.id,
        description: `Comment added to task ${task.title} by ${user.name || user.email}`,
        userId: user.id,
        projectId: task.projectId,
        taskId: params.id,
      },
    });

    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Create task comment error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create task comment' },
      { status: 500 }
    );
  }
}