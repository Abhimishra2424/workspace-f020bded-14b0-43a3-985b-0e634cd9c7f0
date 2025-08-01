'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowLeft, 
  Users, 
  MessageSquare, 
  Video, 
  FileText, 
  Share2,
  Send,
  Plus,
  Search,
  Clock,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';

interface WorkshopSession {
  id: string;
  title: string;
  description: string;
  project: {
    id: string;
    name: string;
  };
  host: {
    id: string;
    name?: string;
    email: string;
    avatar?: string;
  };
  participants: Array<{
    id: string;
    name?: string;
    email: string;
    avatar?: string;
  }>;
  status: 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  scheduledAt: string;
  duration: number; // in minutes
  recordingUrl?: string;
  materials: Array<{
    id: string;
    name: string;
    type: 'document' | 'image' | 'link';
    url: string;
  }>;
}

interface ChatMessage {
  id: string;
  content: string;
  author: {
    id: string;
    name?: string;
    email: string;
    avatar?: string;
  };
  timestamp: string;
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

export default function WorkshopPage() {
  const [user, setUser] = useState<User | null>(null);
  const [sessions, setSessions] = useState<WorkshopSession[]>([]);
  const [activeSession, setActiveSession] = useState<WorkshopSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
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
      fetchWorkshopSessions();
    } catch (error) {
      console.error('Error parsing user data:', error);
      router.push('/login');
    }
  }, [router]);

  const fetchWorkshopSessions = async () => {
    try {
      // Mock workshop sessions for demo purposes
      // In a real app, this would fetch from an API
      const mockSessions: WorkshopSession[] = [
        {
          id: '1',
          title: 'Project Kickoff Meeting',
          description: 'Initial project planning and team introduction',
          project: {
            id: '1',
            name: 'Website Redesign',
          },
          host: {
            id: '1',
            name: 'John Doe',
            email: 'john@example.com',
            avatar: '',
          },
          participants: [
            {
              id: '1',
              name: 'John Doe',
              email: 'john@example.com',
              avatar: '',
            },
            {
              id: '2',
              name: 'Jane Smith',
              email: 'jane@example.com',
              avatar: '',
            },
            {
              id: '3',
              name: 'Mike Johnson',
              email: 'mike@example.com',
              avatar: '',
            },
          ],
          status: 'COMPLETED',
          scheduledAt: '2024-01-15T10:00:00Z',
          duration: 60,
          recordingUrl: 'https://example.com/recording1',
          materials: [
            {
              id: '1',
              name: 'Project Brief',
              type: 'document',
              url: 'https://example.com/brief.pdf',
            },
            {
              id: '2',
              name: 'Design Mockups',
              type: 'image',
              url: 'https://example.com/mockups.png',
            },
          ],
        },
        {
          id: '2',
          title: 'Sprint Planning',
          description: 'Plan the next sprint tasks and priorities',
          project: {
            id: '1',
            name: 'Website Redesign',
          },
          host: {
            id: '2',
            name: 'Jane Smith',
            email: 'jane@example.com',
            avatar: '',
          },
          participants: [
            {
              id: '1',
              name: 'John Doe',
              email: 'john@example.com',
              avatar: '',
            },
            {
              id: '2',
              name: 'Jane Smith',
              email: 'jane@example.com',
              avatar: '',
            },
            {
              id: '4',
              name: 'Sarah Wilson',
              email: 'sarah@example.com',
              avatar: '',
            },
          ],
          status: 'ACTIVE',
          scheduledAt: '2024-01-20T14:00:00Z',
          duration: 90,
          materials: [
            {
              id: '3',
              name: 'Sprint Backlog',
              type: 'document',
              url: 'https://example.com/backlog.pdf',
            },
          ],
        },
        {
          id: '3',
          title: 'Design Review',
          description: 'Review and approve design concepts',
          project: {
            id: '2',
            name: 'Mobile App',
          },
          host: {
            id: '1',
            name: 'John Doe',
            email: 'john@example.com',
            avatar: '',
          },
          participants: [
            {
              id: '1',
              name: 'John Doe',
              email: 'john@example.com',
              avatar: '',
            },
            {
              id: '3',
              name: 'Mike Johnson',
              email: 'mike@example.com',
              avatar: '',
            },
          ],
          status: 'SCHEDULED',
          scheduledAt: '2024-01-25T11:00:00Z',
          duration: 45,
          materials: [
            {
              id: '4',
              name: 'Design Concepts',
              type: 'image',
              url: 'https://example.com/concepts.png',
            },
          ],
        },
      ];

      setSessions(mockSessions);
      
      // Mock chat messages
      const mockMessages: ChatMessage[] = [
        {
          id: '1',
          content: 'Welcome to the sprint planning session!',
          author: {
            id: '2',
            name: 'Jane Smith',
            email: 'jane@example.com',
            avatar: '',
          },
          timestamp: '2024-01-20T14:00:00Z',
        },
        {
          id: '2',
          content: 'Great! Let\'s start by reviewing the backlog.',
          author: {
            id: '1',
            name: 'John Doe',
            email: 'john@example.com',
            avatar: '',
          },
          timestamp: '2024-01-20T14:01:00Z',
        },
        {
          id: '3',
          content: 'I think we should prioritize the authentication module first.',
          author: {
            id: '4',
            name: 'Sarah Wilson',
            email: 'sarah@example.com',
            avatar: '',
          },
          timestamp: '2024-01-20T14:02:00Z',
        },
      ];

      setMessages(mockMessages);
    } catch (error) {
      console.error('Fetch workshop sessions error:', error);
      toast.error('Failed to fetch workshop sessions');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSession = (session: WorkshopSession) => {
    setActiveSession(session);
    toast.success(`Joined session: ${session.title}`);
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !activeSession || !user) return;

    const message: ChatMessage = {
      id: Date.now().toString(),
      content: newMessage,
      author: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
      },
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, message]);
    setNewMessage('');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-800';
      case 'COMPLETED': return 'bg-blue-100 text-blue-800';
      case 'SCHEDULED': return 'bg-yellow-100 text-yellow-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredSessions = sessions.filter(session =>
    session.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    session.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    session.project.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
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
              <h1 className="ml-3 text-xl font-bold text-gray-900">Workshop</h1>
            </div>
            <div className="flex items-center space-x-4">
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
          <h1 className="text-3xl font-bold text-gray-900">Workshop & Collaboration</h1>
          <p className="text-gray-600">Host and join collaborative sessions with your team</p>
        </div>

        {activeSession ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Session Area */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl">{activeSession.title}</CardTitle>
                      <CardDescription>{activeSession.description}</CardDescription>
                    </div>
                    <Badge className={getStatusColor(activeSession.status)}>
                      {activeSession.status}
                    </Badge>
                  </div>
                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 mr-1" />
                      {activeSession.duration} minutes
                    </div>
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-1" />
                      {activeSession.participants.length} participants
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="video" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="video">Video Call</TabsTrigger>
                      <TabsTrigger value="materials">Materials</TabsTrigger>
                      <TabsTrigger value="participants">Participants</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="video" className="mt-4">
                      <div className="bg-gray-900 rounded-lg aspect-video flex items-center justify-center">
                        <div className="text-center text-white">
                          <Video className="h-16 w-16 mx-auto mb-4" />
                          <p>Video conference would be embedded here</p>
                          <p className="text-sm text-gray-400">Integration with WebRTC or similar service</p>
                        </div>
                      </div>
                      <div className="flex justify-center space-x-4 mt-4">
                        <Button variant="outline">
                          <Video className="h-4 w-4 mr-2" />
                          Start Camera
                        </Button>
                        <Button variant="outline">
                          <Share2 className="h-4 w-4 mr-2" />
                          Share Screen
                        </Button>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="materials" className="mt-4">
                      <div className="space-y-4">
                        {activeSession.materials.map((material) => (
                          <Card key={material.id}>
                            <CardContent className="flex items-center justify-between p-4">
                              <div className="flex items-center space-x-3">
                                <FileText className="h-5 w-5 text-gray-400" />
                                <div>
                                  <p className="font-medium">{material.name}</p>
                                  <p className="text-sm text-gray-500">{material.type}</p>
                                </div>
                              </div>
                              <Button variant="outline" size="sm">
                                View
                              </Button>
                            </CardContent>
                          </Card>
                        ))}
                        {activeSession.materials.length === 0 && (
                          <p className="text-center text-gray-500">No materials shared yet</p>
                        )}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="participants" className="mt-4">
                      <div className="space-y-3">
                        {activeSession.participants.map((participant) => (
                          <div key={participant.id} className="flex items-center space-x-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={participant.avatar} />
                              <AvatarFallback>
                                {participant.name?.charAt(0) || participant.email.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{participant.name || participant.email}</p>
                              <p className="text-sm text-gray-500">{participant.email}</p>
                            </div>
                            {participant.id === activeSession.host.id && (
                              <Badge variant="secondary">Host</Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>

            {/* Chat Panel */}
            <div className="lg:col-span-1">
              <Card className="h-[600px] flex flex-col">
                <CardHeader>
                  <CardTitle className="text-lg">Session Chat</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col">
                  <div className="flex-1 overflow-y-auto space-y-3 mb-4">
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.author.id === user.id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-lg p-3 ${
                            message.author.id === user.id
                              ? 'bg-blue-500 text-white'
                              : 'bg-gray-200 text-gray-900'
                          }`}
                        >
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="text-sm font-medium">
                              {message.author.name || message.author.email}
                            </span>
                            <span className="text-xs opacity-70">
                              {new Date(message.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-sm">{message.content}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex space-x-2">
                    <Input
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    />
                    <Button onClick={handleSendMessage} size="sm">
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header with Search and Create */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex-1 max-w-md">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search sessions..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Session
              </Button>
            </div>

            {/* Sessions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSessions.map((session) => (
                <Card key={session.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg line-clamp-2">{session.title}</CardTitle>
                      <Badge className={getStatusColor(session.status)}>
                        {session.status}
                      </Badge>
                    </div>
                    <CardDescription className="line-clamp-2">
                      {session.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Project:</span>
                        <Badge variant="outline">{session.project.name}</Badge>
                      </div>
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Host:</span>
                        <div className="flex items-center space-x-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={session.host.avatar} />
                            <AvatarFallback className="text-xs">
                              {session.host.name?.charAt(0) || session.host.email.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs">
                            {session.host.name || session.host.email}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Participants:</span>
                        <div className="flex -space-x-2">
                          {session.participants.slice(0, 3).map((participant) => (
                            <Avatar key={participant.id} className="h-6 w-6 border-2 border-white">
                              <AvatarImage src={participant.avatar} />
                              <AvatarFallback className="text-xs">
                                {participant.name?.charAt(0) || participant.email.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                          ))}
                          {session.participants.length > 3 && (
                            <div className="h-6 w-6 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center">
                              <span className="text-xs font-medium text-gray-600">
                                +{session.participants.length - 3}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Scheduled:</span>
                        <span className="text-xs">
                          {new Date(session.scheduledAt).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Duration:</span>
                        <span className="text-xs">{session.duration} min</span>
                      </div>

                      <div className="pt-2">
                        <Button 
                          className="w-full" 
                          onClick={() => handleJoinSession(session)}
                          disabled={session.status === 'CANCELLED'}
                        >
                          {session.status === 'ACTIVE' ? 'Join Session' : 
                           session.status === 'SCHEDULED' ? 'Join Session' :
                           session.status === 'COMPLETED' ? 'View Recording' :
                           'Session Cancelled'}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {filteredSessions.length === 0 && (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <MessageSquare className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No workshop sessions found</h3>
                  <p className="text-gray-500 mb-4">Create your first collaborative session</p>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Session
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}