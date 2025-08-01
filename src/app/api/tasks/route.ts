import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/middleware';

const createTaskSchema = z.object({
  title: z.string().min(2, 'Task title must be at least 2 characters'),
  description: z.string().optional(),
  projectId: z.string(),
  assigneeId: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional().default('MEDIUM'),
  status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'CANCELLED']).optional().default('TODO'),
  dueDate: z.string().optional(),
});

// GET /api/tasks - Get all tasks for the authenticated user
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    requirePermission(user, 'read:tasks');

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const projectId = searchParams.get('projectId');
    const status = searchParams.get('status');
    const assigneeId = searchParams.get('assigneeId');
    const priority = searchParams.get('priority');

    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (assigneeId) where.assigneeId = assigneeId;
    if (priority) where.priority = priority;

    // If user is not admin or project manager, only show tasks from projects they're member of
    if (!user.role.name.includes('ADMIN') && !user.role.name.includes('PROJECT_MANAGER')) {
      where.project = {
        members: {
          some: {
            userId: user.id,
          },
        },
      };
    }

    const [tasks, total] = await Promise.all([
      db.task.findMany({
        where,
        include: {
          project: {
            select: {
              id: true,
              name: true,
            },
          },
          assignee: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
          reporter: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          comments: {
            select: {
              id: true,
            },
          },
        },
        orderBy: [
          { priority: 'desc' },
          { dueDate: 'asc' },
          { createdAt: 'desc' },
        ],
        skip,
        take: limit,
      }),
      db.task.count({ where }),
    ]);

    return NextResponse.json({
      tasks,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to fetch tasks' },
      { status: 500 }
    );
  }
}

// POST /api/tasks - Create new task
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    requirePermission(user, 'create:tasks');

    const body = await request.json();
    const { title, description, projectId, assigneeId, priority, status, dueDate } = createTaskSchema.parse(body);

    // Check if project exists and user has access
    const project = await db.project.findUnique({
      where: { id: projectId },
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

    // Check if user has access to this project
    if (!user.role.name.includes('ADMIN') && !user.role.name.includes('PROJECT_MANAGER')) {
      const isMember = project.members.length > 0;
      if (!isMember) {
        return NextResponse.json(
          { error: 'Access denied to this project' },
          { status: 403 }
        );
      }
    }

    // Create task
    const task = await db.task.create({
      data: {
        title,
        description,
        projectId,
        assigneeId,
        reporterId: user.id,
        priority,
        status,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
          },
        },
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
        reporter: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    // Log activity
    await db.activityHistory.create({
      data: {
        action: 'CREATE_TASK',
        entityType: 'task',
        entityId: task.id,
        description: `Task ${task.title} created by ${user.name || user.email}`,
        userId: user.id,
        projectId: task.projectId,
        taskId: task.id,
      },
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Create task error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create task' },
      { status: 500 }
    );
  }
}