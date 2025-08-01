import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/middleware';

const updateTaskSchema = z.object({
  title: z.string().min(2, 'Task title must be at least 2 characters').optional(),
  description: z.string().optional(),
  assigneeId: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'CANCELLED']).optional(),
  dueDate: z.string().optional(),
});

interface RouteParams {
  params: { id: string };
}

// GET /api/tasks/[id] - Get single task
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(request);
    requirePermission(user, 'read:tasks');

    const task = await db.task.findUnique({
      where: { id: params.id },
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
      const projectMember = await db.projectMember.findUnique({
        where: {
          userId_projectId: {
            userId: user.id,
            projectId: task.projectId,
          },
        },
      });

      if (!projectMember) {
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 }
        );
      }
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error('Get task error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to fetch task' },
      { status: 500 }
    );
  }
}

// PUT /api/tasks/[id] - Update task
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(request);
    requirePermission(user, 'update:tasks');

    const body = await request.json();
    const { title, description, assigneeId, priority, status, dueDate } = updateTaskSchema.parse(body);

    // Check if task exists
    const existingTask = await db.task.findUnique({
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

    if (!existingTask) {
      return NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      );
    }

    // Check if user has permission to update this task
    if (!user.role.name.includes('ADMIN') && !user.role.name.includes('PROJECT_MANAGER')) {
      const isMember = existingTask.project.members.length > 0;
      const isAssignee = existingTask.assigneeId === user.id;
      const isReporter = existingTask.reporterId === user.id;
      
      if (!isMember && !isAssignee && !isReporter) {
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 }
        );
      }

      // Regular users can only update their own tasks unless they have update:own:tasks permission
      if (!hasPermission(user, 'update:own:tasks') && !isAssignee && !isReporter) {
        return NextResponse.json(
          { error: 'You can only update your own tasks' },
          { status: 403 }
        );
      }
    }

    // Update task
    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (assigneeId !== undefined) updateData.assigneeId = assigneeId;
    if (priority !== undefined) updateData.priority = priority;
    if (status !== undefined) updateData.status = status;
    if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;

    const updatedTask = await db.task.update({
      where: { id: params.id },
      data: updateData,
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
        action: 'UPDATE_TASK',
        entityType: 'task',
        entityId: updatedTask.id,
        description: `Task ${updatedTask.title} updated by ${user.name || user.email}`,
        userId: user.id,
        projectId: updatedTask.projectId,
        taskId: updatedTask.id,
      },
    });

    return NextResponse.json(updatedTask);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Update task error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to update task' },
      { status: 500 }
    );
  }
}

// DELETE /api/tasks/[id] - Delete task
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(request);
    requirePermission(user, 'delete:tasks');

    // Check if task exists
    const existingTask = await db.task.findUnique({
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

    if (!existingTask) {
      return NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      );
    }

    // Check if user has permission to delete this task
    if (!user.role.name.includes('ADMIN') && !user.role.name.includes('PROJECT_MANAGER')) {
      const isMember = existingTask.project.members.length > 0;
      const isAssignee = existingTask.assigneeId === user.id;
      const isReporter = existingTask.reporterId === user.id;
      
      if (!isMember && !isAssignee && !isReporter) {
        return NextResponse.json(
          { error: 'Access denied' },
          { status: 403 }
        );
      }
    }

    // Delete task
    await db.task.delete({
      where: { id: params.id },
    });

    // Log activity
    await db.activityHistory.create({
      data: {
        action: 'DELETE_TASK',
        entityType: 'task',
        entityId: params.id,
        description: `Task ${existingTask.title} deleted by ${user.name || user.email}`,
        userId: user.id,
        projectId: existingTask.projectId,
      },
    });

    return NextResponse.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to delete task' },
      { status: 500 }
    );
  }
}

// Helper function to check permissions
function hasPermission(user: any, permission: string): boolean {
  if (!user.role?.permissions) return false;
  try {
    const permissions = JSON.parse(user.role.permissions);
    return permissions.includes(permission);
  } catch {
    return false;
  }
}