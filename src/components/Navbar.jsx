import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CircleUserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm lg:text-base font-medium whitespace-nowrap transition-colors ${
      isActive ? 'text-[#2B7FFF]' : 'text-gray-700 hover:text-[#2B7FFF]'
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
      isActive ? 'text-[#2B7FFF]' : 'text-gray-700 hover:text-[#2B7FFF]'
    }`;

  return (
    <header className="w-full bg-white border-b border-gray-200/80 sticky top-0 z-40">
      <div className="w-full px-4 sm:px-8 lg:px-14 h-14 md:h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-baseline gap-2.5 shrink-0">
          <span className="text-lg md:text-xl font-extrabold tracking-tight text-[#2B7FFF]">
            FINDIT
          </span>
          <span className="hidden lg:inline text-sm text-gray-500 font-normal">
            You can find it here
          </span>
        </Link>

        {/* Navigation Links & User Actions */}
        <div className="flex items-center gap-3 md:gap-5 lg:gap-7">
          <nav className="hidden md:flex items-center gap-5 lg:gap-7">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/lost" className={navLinkClass}>
              Lost Items
            </NavLink>
            <NavLink to="/found" className={navLinkClass}>
              Found Items
            </NavLink>
            <NavLink to="/post" className={navLinkClass}>
              Report Item
            </NavLink>
          </nav>

          {user ? (
            <div className="flex items-center gap-3 md:gap-4">
              <Link
                to="/dashboard"
                title={`${user.full_name} — Dashboard`}
                className="text-gray-800 hover:text-[#2B7FFF] transition-colors"
              >
                <CircleUserRound className="w-5 h-5 md:w-6 md:h-6 stroke-[1.75]" />
              </Link>
              <button
                onClick={handleLogout}
                className="text-xs md:text-sm font-medium text-gray-500 hover:text-red-600 transition-colors cursor-pointer whitespace-nowrap"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 md:gap-3">
              <Link
                to="/login"
                className="rounded-lg border border-[#2B7FFF] px-3 py-1 sm:px-3.5 sm:py-1.5 lg:px-5 lg:py-1.5 text-xs sm:text-sm lg:text-base font-medium text-[#2B7FFF] hover:bg-blue-50 transition-colors whitespace-nowrap"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#2B7FFF] px-3 py-1 sm:px-3.5 sm:py-1.5 lg:px-5 lg:py-1.5 text-xs sm:text-sm lg:text-base font-medium text-white hover:bg-[#1E6CEB] transition-colors whitespace-nowrap"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Links */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-gray-100 bg-white px-4 py-2 flex items-center justify-around gap-3 overflow-x-auto"
      >
        <NavLink to="/" end className={mobileNavLinkClass}>
          Home
        </NavLink>
        <NavLink to="/lost" className={mobileNavLinkClass}>
          Lost Items
        </NavLink>
        <NavLink to="/found" className={mobileNavLinkClass}>
          Found Items
        </NavLink>
        <NavLink to="/post" className={mobileNavLinkClass}>
          Report Item
        </NavLink>
      </nav>
    </header>
  );
}