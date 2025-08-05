import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  BookOpen,
  Users,
  Clock,
  BarChart3,
  Plus,
  Calendar,
  Trophy,
  Target,
  TrendingUp,
  FileText,
  CheckCircle,
  AlertCircle,
  PlayCircle,
  Star,
  Award
} from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-toastify';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  const [recentQuizzes, setRecentQuizzes] = useState([]);
  const [recentResults, setRecentResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      if (user.role === 'student') {
        // Fetch student stats and recent results
        const [statsRes, resultsRes, quizzesRes] = await Promise.all([
          axios.get('/api/results/student/stats'),
          axios.get('/api/results/student?limit=5'),
          axios.get('/api/quizzes?status=active&limit=5')
        ]);
        
        setStats(statsRes.data);
        setRecentResults(resultsRes.data.results || []);
        setRecentQuizzes(quizzesRes.data.quizzes || []);
      } else if (user.role === 'lecturer') {
        // Fetch lecturer stats and recent quizzes
        const [quizzesRes] = await Promise.all([
          axios.get('/api/quizzes?limit=5')
        ]);
        
        setRecentQuizzes(quizzesRes.data.quizzes || []);
        
        // Calculate basic stats from quizzes
        const totalQuizzes = quizzesRes.data.total || 0;
        setStats({
          totalQuizzes,
          activeQuizzes: quizzesRes.data.quizzes?.filter(q => q.status === 'active').length || 0,
          totalQuestions: 0 // Will be updated when we fetch questions
        });
      } else if (user.role === 'admin') {
        // Fetch admin overview stats
        const statsRes = await axios.get('/api/users/stats/overview');
        setStats(statsRes.data);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getQuizStatus = (quiz) => {
    const now = new Date();
    const startTime = new Date(quiz.startTime);
    const endTime = new Date(quiz.endTime);
    
    if (now < startTime) return 'upcoming';
    if (now > endTime) return 'ended';
    return 'active';
  };

  const getStatusBadge = (status) => {
    const badges = {
      active: 'badge-success',
      upcoming: 'badge-warning',
      ended: 'badge-gray',
      completed: 'badge-primary'
    };
    return badges[status] || 'badge-gray';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            {getGreeting()}, {user.name}!
          </h1>
          <p className="text-gray-600 mt-2">
            Welcome to your {user.role} dashboard
          </p>
        </div>

        {/* Student Dashboard */}
        {user.role === 'student' && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <FileText className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Quizzes Taken</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.totalQuizzes || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Trophy className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Average Score</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.averagePercentage?.toFixed(1) || 0}%</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-yellow-100 rounded-lg">
                      <Target className="w-6 h-6 text-yellow-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Pass Rate</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.passRate?.toFixed(1) || 0}%</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Star className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Best Score</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.bestPercentage?.toFixed(1) || 0}%</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Available Quizzes */}
              <div className="card">
                <div className="card-header">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium text-gray-900">Available Quizzes</h3>
                    <Link to="/quizzes" className="text-blue-600 hover:text-blue-500 text-sm font-medium">
                      View All
                    </Link>
                  </div>
                </div>
                <div className="card-body">
                  {recentQuizzes.length > 0 ? (
                    <div className="space-y-4">
                      {recentQuizzes.map((quiz) => {
                        const status = getQuizStatus(quiz);
                        return (
                          <div key={quiz._id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900">{quiz.title}</h4>
                              <p className="text-sm text-gray-600">{quiz.subject}</p>
                              <div className="flex items-center mt-2 space-x-4">
                                <span className={`badge ${getStatusBadge(status)}`}>
                                  {status}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {quiz.duration} minutes
                                </span>
                              </div>
                            </div>
                            {status === 'active' && (
                              <Link
                                to={`/quiz/${quiz._id}/take`}
                                className="btn-primary btn-sm"
                              >
                                <PlayCircle className="w-4 h-4 mr-1" />
                                Start
                              </Link>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">No quizzes available</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Results */}
              <div className="card">
                <div className="card-header">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium text-gray-900">Recent Results</h3>
                    <Link to="/results" className="text-blue-600 hover:text-blue-500 text-sm font-medium">
                      View All
                    </Link>
                  </div>
                </div>
                <div className="card-body">
                  {recentResults.length > 0 ? (
                    <div className="space-y-4">
                      {recentResults.map((result) => (
                        <div key={result._id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{result.quiz?.title}</h4>
                            <p className="text-sm text-gray-600">{formatDate(result.submittedAt)}</p>
                            <div className="flex items-center mt-2">
                              <span className={`badge ${result.passed ? 'badge-success' : 'badge-danger'}`}>
                                {result.passed ? 'Passed' : 'Failed'}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-gray-900">{result.percentage.toFixed(1)}%</p>
                            <p className="text-sm text-gray-600">{result.marksObtained}/{result.totalMarks}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500">No results yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* Lecturer Dashboard */}
        {user.role === 'lecturer' && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <FileText className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Quizzes</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.totalQuizzes || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Active Quizzes</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.activeQuizzes || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-yellow-100 rounded-lg">
                      <BookOpen className="w-6 h-6 text-yellow-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Questions</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.totalQuestions || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Users className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Students</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.totalStudents || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <Link to="/quiz/create" className="card hover:shadow-md transition-shadow duration-200">
                <div className="card-body text-center">
                  <Plus className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <h3 className="font-medium text-gray-900">Create Quiz</h3>
                  <p className="text-sm text-gray-600">Start a new quiz</p>
                </div>
              </Link>
              
              <Link to="/questions/create" className="card hover:shadow-md transition-shadow duration-200">
                <div className="card-body text-center">
                  <BookOpen className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <h3 className="font-medium text-gray-900">Add Question</h3>
                  <p className="text-sm text-gray-600">Build question bank</p>
                </div>
              </Link>
              
              <Link to="/questions" className="card hover:shadow-md transition-shadow duration-200">
                <div className="card-body text-center">
                  <FileText className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                  <h3 className="font-medium text-gray-900">Question Bank</h3>
                  <p className="text-sm text-gray-600">Manage questions</p>
                </div>
              </Link>
              
              <Link to="/quizzes" className="card hover:shadow-md transition-shadow duration-200">
                <div className="card-body text-center">
                  <BarChart3 className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <h3 className="font-medium text-gray-900">View Results</h3>
                  <p className="text-sm text-gray-600">Check performance</p>
                </div>
              </Link>
            </div>

            {/* Recent Quizzes */}
            <div className="card">
              <div className="card-header">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">Recent Quizzes</h3>
                  <Link to="/quizzes" className="text-blue-600 hover:text-blue-500 text-sm font-medium">
                    View All
                  </Link>
                </div>
              </div>
              <div className="card-body">
                {recentQuizzes.length > 0 ? (
                  <div className="space-y-4">
                    {recentQuizzes.map((quiz) => {
                      const status = getQuizStatus(quiz);
                      return (
                        <div key={quiz._id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{quiz.title}</h4>
                            <p className="text-sm text-gray-600">{quiz.subject}</p>
                            <div className="flex items-center mt-2 space-x-4">
                              <span className={`badge ${getStatusBadge(status)}`}>
                                {status}
                              </span>
                              <span className="text-xs text-gray-500">
                                {quiz.questions?.length || 0} questions
                              </span>
                              <span className="text-xs text-gray-500">
                                {formatDate(quiz.startTime)}
                              </span>
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <Link
                              to={`/quiz/${quiz._id}`}
                              className="btn-outline btn-sm"
                            >
                              View
                            </Link>
                            <Link
                              to={`/quiz/${quiz._id}/results`}
                              className="btn-primary btn-sm"
                            >
                              Results
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No quizzes created yet</p>
                    <Link to="/quiz/create" className="btn-primary mt-4">
                      Create Your First Quiz
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Admin Dashboard */}
        {user.role === 'admin' && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Users className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Users</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.totalUsers || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <FileText className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Quizzes</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.totalQuizzes || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-yellow-100 rounded-lg">
                      <BookOpen className="w-6 h-6 text-yellow-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Total Questions</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.totalQuestions || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card">
                <div className="card-body">
                  <div className="flex items-center">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <Award className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-600">Quiz Attempts</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.totalAttempts || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <Link to="/admin/users" className="card hover:shadow-md transition-shadow duration-200">
                <div className="card-body text-center">
                  <Users className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <h3 className="font-medium text-gray-900">Manage Users</h3>
                  <p className="text-sm text-gray-600">View and manage all users</p>
                </div>
              </Link>
              
              <Link to="/admin/stats" className="card hover:shadow-md transition-shadow duration-200">
                <div className="card-body text-center">
                  <BarChart3 className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <h3 className="font-medium text-gray-900">System Stats</h3>
                  <p className="text-sm text-gray-600">View detailed analytics</p>
                </div>
              </Link>
              
              <Link to="/admin/settings" className="card hover:shadow-md transition-shadow duration-200">
                <div className="card-body text-center">
                  <AlertCircle className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                  <h3 className="font-medium text-gray-900">System Settings</h3>
                  <p className="text-sm text-gray-600">Configure system</p>
                </div>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Dashboard;