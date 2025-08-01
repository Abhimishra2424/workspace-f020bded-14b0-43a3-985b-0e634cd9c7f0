'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import { 
  TrendingUp, 
  Users, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Target
} from 'lucide-react';
import { toast } from 'sonner';

interface AnalyticsData {
  projects: {
    total: number;
    active: number;
    completed: number;
    onHold: number;
    archived: number;
  };
  tasks: {
    total: number;
    todo: number;
    inProgress: number;
    review: number;
    done: number;
    cancelled: number;
    overdue: number;
  };
  users: {
    total: number;
    active: number;
  };
  activity: {
    daily: Array<{ date: string; count: number }>;
    weekly: Array<{ week: string; count: number }>;
    monthly: Array<{ month: string; count: number }>;
  };
  taskDistribution: Array<{ status: string; count: number; color: string }>;
  projectProgress: Array<{ name: string; completed: number; total: number }>;
  userProductivity: Array<{ name: string; completed: number; assigned: number }>;
}

interface User {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  role: {
    name: string;
    permissions: string;
  };
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

export default function AnalyticsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('week');
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      router.push('/login');
      return;
    }

    try {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      fetchAnalytics();
    } catch (error) {
      console.error('Error parsing user data:', error);
      router.push('/login');
    }
  }, [router]);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      
      // Mock analytics data for demo purposes
      // In a real app, this would fetch from an analytics API
      const mockAnalytics: AnalyticsData = {
        projects: {
          total: 12,
          active: 8,
          completed: 3,
          onHold: 1,
          archived: 0,
        },
        tasks: {
          total: 45,
          todo: 12,
          inProgress: 18,
          review: 8,
          done: 5,
          cancelled: 2,
          overdue: 3,
        },
        users: {
          total: 24,
          active: 22,
        },
        activity: {
          daily: [
            { date: 'Mon', count: 12 },
            { date: 'Tue', count: 19 },
            { date: 'Wed', count: 15 },
            { date: 'Thu', count: 22 },
            { date: 'Fri', count: 18 },
            { date: 'Sat', count: 8 },
            { date: 'Sun', count: 5 },
          ],
          weekly: [
            { week: 'W1', count: 85 },
            { week: 'W2', count: 92 },
            { week: 'W3', count: 78 },
            { week: 'W4', count: 96 },
          ],
          monthly: [
            { month: 'Jan', count: 320 },
            { month: 'Feb', count: 380 },
            { month: 'Mar', count: 350 },
            { month: 'Apr', count: 410 },
          ],
        },
        taskDistribution: [
          { status: 'To Do', count: 12, color: '#8884D8' },
          { status: 'In Progress', count: 18, color: '#82CA9D' },
          { status: 'Review', count: 8, color: '#FFBB28' },
          { status: 'Done', count: 5, color: '#00C49F' },
          { status: 'Cancelled', count: 2, color: '#FF8042' },
        ],
        projectProgress: [
          { name: 'Website Redesign', completed: 8, total: 12 },
          { name: 'Mobile App', completed: 15, total: 20 },
          { name: 'API Development', completed: 6, total: 8 },
          { name: 'Marketing Campaign', completed: 3, total: 5 },
        ],
        userProductivity: [
          { name: 'John Doe', completed: 12, assigned: 15 },
          { name: 'Jane Smith', completed: 8, assigned: 10 },
          { name: 'Mike Johnson', completed: 15, assigned: 18 },
          { name: 'Sarah Wilson', completed: 6, assigned: 8 },
        ],
      };

      setAnalytics(mockAnalytics);
    } catch (error) {
      console.error('Fetch analytics error:', error);
      toast.error('Failed to fetch analytics data');
    } finally {
      setLoading(false);
    }
  };

  const getActivityData = () => {
    if (!analytics) return [];
    
    switch (timeRange) {
      case 'day':
        return analytics.activity.daily;
      case 'month':
        return analytics.activity.monthly;
      default:
        return analytics.activity.weekly;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user || !analytics) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <Button variant="ghost" onClick={() => router.back()} className="mr-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div className="relative w-8 h-8">
                <img
                  src="/logo.svg"
                  alt="Z.ai Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <h1 className="ml-3 text-xl font-bold text-gray-900">Analytics Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="day">Daily</SelectItem>
                  <SelectItem value="week">Weekly</SelectItem>
                  <SelectItem value="month">Monthly</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center space-x-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatar} />
                  <AvatarFallback>
                    {user.name?.charAt(0) || user.email.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:block">
                  <p className="text-sm font-medium text-gray-900">{user.name || user.email}</p>
                  <p className="text-xs text-gray-500">{user.role.name}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => {
                localStorage.removeItem('auth_token');
                localStorage.removeItem('user');
                router.push('/');
              }}>
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600">Track your team's performance and project progress</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.projects.total}</div>
              <p className="text-xs text-muted-foreground">
                {analytics.projects.active} active, {analytics.projects.completed} completed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Tasks</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.tasks.inProgress + analytics.tasks.review}</div>
              <p className="text-xs text-muted-foreground">
                {analytics.tasks.overdue} overdue
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed Tasks</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.tasks.done}</div>
              <p className="text-xs text-muted-foreground">
                {Math.round((analytics.tasks.done / analytics.tasks.total) * 100)}% completion rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Team Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics.users.active}</div>
              <p className="text-xs text-muted-foreground">
                {analytics.users.total} total users
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Activity Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Activity Overview</CardTitle>
              <CardDescription>Team activity over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={getActivityData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey={timeRange === 'day' ? 'date' : timeRange === 'month' ? 'month' : 'week'} />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#8884d8" fill="#8884d8" fillOpacity={0.6} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Task Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Task Distribution</CardTitle>
              <CardDescription>Current task status breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={analytics.taskDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {analytics.taskDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Project Progress */}
          <Card>
            <CardHeader>
              <CardTitle>Project Progress</CardTitle>
              <CardDescription>Completion status of active projects</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.projectProgress}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="completed" fill="#00C49F" name="Completed" />
                  <Bar dataKey="total" fill="#8884D8" name="Total Tasks" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* User Productivity */}
          <Card>
            <CardHeader>
              <CardTitle>User Productivity</CardTitle>
              <CardDescription>Task completion by team members</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analytics.userProductivity}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="completed" fill="#00C49F" name="Completed" />
                  <Bar dataKey="assigned" fill="#8884D8" name="Assigned" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Project Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Active</span>
                <Badge variant="secondary">{analytics.projects.active}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Completed</span>
                <Badge variant="default">{analytics.projects.completed}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">On Hold</span>
                <Badge variant="outline">{analytics.projects.onHold}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Archived</span>
                <Badge variant="secondary">{analytics.projects.archived}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Task Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">To Do</span>
                <Badge variant="secondary">{analytics.tasks.todo}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">In Progress</span>
                <Badge variant="outline">{analytics.tasks.inProgress}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Review</span>
                <Badge variant="outline">{analytics.tasks.review}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Done</span>
                <Badge variant="default">{analytics.tasks.done}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Overdue</span>
                <Badge variant="destructive">{analytics.tasks.overdue}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Completion Rate</span>
                <span className="font-medium">
                  {Math.round((analytics.tasks.done / analytics.tasks.total) * 100)}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Avg. Tasks/Project</span>
                <span className="font-medium">
                  {Math.round(analytics.tasks.total / analytics.projects.total)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Active Users</span>
                <span className="font-medium">{analytics.users.active}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Overdue Tasks</span>
                <span className="font-medium text-red-600">{analytics.tasks.overdue}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}