import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { getDefaultRouteForRole } from '../../utils/queryParams';

export function UnauthorizedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleReturn = () => {
    if (user) {
      navigate(getDefaultRouteForRole(user.role), { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-slate-900">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Your current clinical role does not have permission to view this section.
        </p>
        <div className="mt-6">
          <Button onClick={handleReturn}>Return to Workspace</Button>
        </div>
      </div>
    </div>
  );
}
