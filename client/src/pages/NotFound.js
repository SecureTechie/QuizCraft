import React from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowLeft, Search, BookOpen } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center">
        {/* 404 Illustration */}
        <div className="mb-8">
          <div className="relative">
            <div className="text-9xl font-bold text-blue-200 select-none">
              404
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-24 h-24 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
                <Search className="w-12 h-12 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Page Not Found
          </h1>
          <p className="text-lg text-gray-600 mb-2">
            Oops! The page you're looking for doesn't exist.
          </p>
          <p className="text-gray-500">
            It might have been moved, deleted, or you entered the wrong URL.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-4">
          <Link
            to="/"
            className="inline-flex items-center justify-center w-full px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors duration-200 shadow-lg"
          >
            <Home className="w-5 h-5 mr-2" />
            Go to Homepage
          </Link>
          
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center justify-center w-full px-6 py-3 bg-gray-600 text-white font-medium rounded-lg hover:bg-gray-700 transition-colors duration-200"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Go Back
          </button>
        </div>

        {/* Helpful Links */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Looking for something specific?
          </h3>
          <div className="grid grid-cols-1 gap-3">
            <Link
              to="/login"
              className="flex items-center justify-center px-4 py-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors duration-200"
            >
              <BookOpen className="w-4 h-4 mr-2" />
              Sign In
            </Link>
            <Link
              to="/register"
              className="flex items-center justify-center px-4 py-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors duration-200"
            >
              <BookOpen className="w-4 h-4 mr-2" />
              Create Account
            </Link>
            <Link
              to="/help"
              className="flex items-center justify-center px-4 py-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors duration-200"
            >
              <BookOpen className="w-4 h-4 mr-2" />
              Help Center
            </Link>
          </div>
        </div>

        {/* Contact Support */}
        <div className="mt-8 p-4 bg-white rounded-lg shadow-soft">
          <h4 className="font-medium text-gray-900 mb-2">
            Still need help?
          </h4>
          <p className="text-sm text-gray-600 mb-3">
            If you believe this is an error, please contact our support team.
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Contact Support
            <ArrowLeft className="w-4 h-4 ml-1 rotate-180" />
          </Link>
        </div>

        {/* Fun Facts */}
        <div className="mt-8 text-center">
          <p className="text-xs text-gray-400">
            Fun fact: HTTP 404 errors were named after room 404 at CERN, 
            where the World Wide Web was invented!
          </p>
        </div>
      </div>
    </div>
  );
};

export default NotFound;