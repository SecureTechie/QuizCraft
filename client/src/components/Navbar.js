import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Menu, 
  X, 
  User, 
  LogOut, 
  Settings, 
  BookOpen, 
  FileText, 
  BarChart3,
  Users,
  Home
} from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const NavLink = ({ to, children, icon: Icon, onClick }) => (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
        isActive(to)
          ? 'bg-blue-100 text-blue-700'
          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
      }`}
    >
      {Icon && <Icon className="w-4 h-4 mr-2" />}
      {children}
    </Link>
  );

  const MobileNavLink = ({ to, children, icon: Icon, onClick }) => (
    <Link
      to={to}
      onClick={() => {
        setIsMenuOpen(false);
        onClick && onClick();
      }}
      className={`flex items-center px-3 py-2 rounded-md text-base font-medium transition-colors duration-200 ${
        isActive(to)
          ? 'bg-blue-100 text-blue-700'
          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
      }`}
    >
      {Icon && <Icon className="w-5 h-5 mr-3" />}
      {children}
    </Link>
  );

  return (
    <nav className="bg-white shadow-lg border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="ml-3">
                <h1 className="text-xl font-bold text-gray-900">QuizCraft Academy</h1>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <>
                <NavLink to="/dashboard" icon={Home}>
                  Dashboard
                </NavLink>
                
                {user.role === 'lecturer' && (
                  <>
                    <NavLink to="/quizzes" icon={FileText}>
                      Quizzes
                    </NavLink>
                    <NavLink to="/questions" icon={BookOpen}>
                      Questions
                    </NavLink>
                  </>
                )}
                
                {user.role === 'student' && (
                  <>
                    <NavLink to="/quizzes" icon={FileText}>
                      Available Quizzes
                    </NavLink>
                    <NavLink to="/results" icon={BarChart3}>
                      My Results
                    </NavLink>
                  </>
                )}
                
                {user.role === 'admin' && (
                  <>
                    <NavLink to="/admin/users" icon={Users}>
                      Users
                    </NavLink>
                    <NavLink to="/admin/stats" icon={BarChart3}>
                      Statistics
                    </NavLink>
                  </>
                )}

                {/* Profile Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                    className="flex items-center text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                      <User className="w-5 h-5 text-gray-600" />
                    </div>
                    <span className="ml-2 text-gray-700 font-medium">{user.name}</span>
                  </button>

                  {isProfileMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 border border-gray-200">
                      <div className="px-4 py-2 text-sm text-gray-500 border-b border-gray-200">
                        <div className="font-medium text-gray-900">{user.name}</div>
                        <div className="text-xs">{user.email}</div>
                        <div className="text-xs capitalize">{user.role}</div>
                      </div>
                      <Link
                        to="/profile"
                        onClick={() => setIsProfileMenuOpen(false)}
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Profile Settings
                      </Link>
                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          handleLogout();
                        }}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <LogOut className="w-4 h-4 mr-2" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-4">
                <Link
                  to="/login"
                  className="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors duration-200"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
            >
              {isMenuOpen ? (
                <X className="block h-6 w-6" />
              ) : (
                <Menu className="block h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-white border-t border-gray-200">
            {user ? (
              <>
                <div className="px-3 py-2 border-b border-gray-200 mb-2">
                  <div className="text-base font-medium text-gray-800">{user.name}</div>
                  <div className="text-sm text-gray-500">{user.email}</div>
                  <div className="text-sm text-gray-500 capitalize">{user.role}</div>
                </div>
                
                <MobileNavLink to="/dashboard" icon={Home}>
                  Dashboard
                </MobileNavLink>
                
                {user.role === 'lecturer' && (
                  <>
                    <MobileNavLink to="/quizzes" icon={FileText}>
                      Quizzes
                    </MobileNavLink>
                    <MobileNavLink to="/questions" icon={BookOpen}>
                      Questions
                    </MobileNavLink>
                  </>
                )}
                
                {user.role === 'student' && (
                  <>
                    <MobileNavLink to="/quizzes" icon={FileText}>
                      Available Quizzes
                    </MobileNavLink>
                    <MobileNavLink to="/results" icon={BarChart3}>
                      My Results
                    </MobileNavLink>
                  </>
                )}
                
                {user.role === 'admin' && (
                  <>
                    <MobileNavLink to="/admin/users" icon={Users}>
                      Users
                    </MobileNavLink>
                    <MobileNavLink to="/admin/stats" icon={BarChart3}>
                      Statistics
                    </MobileNavLink>
                  </>
                )}
                
                <MobileNavLink to="/profile" icon={Settings}>
                  Profile Settings
                </MobileNavLink>
                
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    handleLogout();
                  }}
                  className="flex items-center w-full px-3 py-2 rounded-md text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                >
                  <LogOut className="w-5 h-5 mr-3" />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <MobileNavLink to="/login">
                  Sign In
                </MobileNavLink>
                <MobileNavLink to="/register">
                  Sign Up
                </MobileNavLink>
              </>
            )}
          </div>
        </div>
      )}

      {/* Click outside to close profile menu */}
      {isProfileMenuOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsProfileMenuOpen(false)}
        />
      )}
    </nav>
  );
};

export default Navbar;