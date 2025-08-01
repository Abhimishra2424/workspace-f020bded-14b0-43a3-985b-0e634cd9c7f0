import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader } from './auth';
import { db } from './db';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  roleId: string;
  role: {
    id: string;
    name: string;
    permissions: string;
  };
}

export async function authenticateUser(request: NextRequest): Promise<{ user: AuthUser } | { error: string; status: number }> {
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader);

  if (!token) {
    return { error: 'No token provided', status: 401 };
  }

  const payload = verifyToken(token);
  if (!payload) {
    return { error: 'Invalid token', status: 401 };
  }

  // Get user from database with role
  const user = await db.user.findUnique({
    where: { id: payload.userId },
    include: {
      role: true,
    },
  });

  if (!user || !user.isActive) {
    return { error: 'User not found or inactive', status: 401 };
  }

  return { user: user as AuthUser };
}

export async function requireAuth(request: NextRequest): Promise<AuthUser> {
  const auth = await authenticateUser(request);
  if ('error' in auth) {
    throw new Error(auth.error);
  }
  return auth.user;
}

export function hasPermission(user: AuthUser, permission: string): boolean {
  if (!user.role?.permissions) return false;
  try {
    const permissions = JSON.parse(user.role.permissions);
    return permissions.includes(permission);
  } catch {
    return false;
  }
}

export function requirePermission(user: AuthUser, permission: string): void {
  if (!hasPermission(user, permission)) {
    throw new Error(`Insufficient permissions: ${permission} required`);
  }
}

export function hasAnyPermission(user: AuthUser, permissions: string[]): boolean {
  return permissions.some(permission => hasPermission(user, permission));
}

export function requireAnyPermission(user: AuthUser, permissions: string[]): void {
  if (!hasAnyPermission(user, permissions)) {
    throw new Error(`Insufficient permissions: One of ${permissions.join(', ')} required`);
  }
}

export function hasAllPermissions(user: AuthUser, permissions: string[]): boolean {
  return permissions.every(permission => hasPermission(user, permission));
}

export function requireAllPermissions(user: AuthUser, permissions: string[]): void {
  if (!hasAllPermissions(user, permissions)) {
    throw new Error(`Insufficient permissions: All of ${permissions.join(', ')} required`);
  }
}

export function isAdmin(user: AuthUser): boolean {
  return user.role.name === 'ADMIN';
}

export function requireAdmin(user: AuthUser): void {
  if (!isAdmin(user)) {
    throw new Error('Admin access required');
  }
}

export function isProjectManager(user: AuthUser): boolean {
  return user.role.name === 'PROJECT_MANAGER' || isAdmin(user);
}

export function requireProjectManager(user: AuthUser): void {
  if (!isProjectManager(user)) {
    throw new Error('Project manager access required');
  }
}

// Middleware factory for specific permissions
export function withPermission(permission: string) {
  return async (request: NextRequest): Promise<NextResponse | AuthUser> => {
    try {
      const user = await requireAuth(request);
      requirePermission(user, permission);
      return user;
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Unauthorized' },
        { status: 401 }
      );
    }
  };
}

// Middleware factory for admin access
export function withAdminAccess() {
  return async (request: NextRequest): Promise<NextResponse | AuthUser> => {
    try {
      const user = await requireAuth(request);
      requireAdmin(user);
      return user;
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Unauthorized' },
        { status: 401 }
      );
    }
  };
}

// Middleware factory for project manager access
export function withProjectManagerAccess() {
  return async (request: NextRequest): Promise<NextResponse | AuthUser> => {
    try {
      const user = await requireAuth(request);
      requireProjectManager(user);
      return user;
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Unauthorized' },
        { status: 401 }
      );
    }
  };
}