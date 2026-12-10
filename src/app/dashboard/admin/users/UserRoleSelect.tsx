'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function UserRoleSelect({ userId, currentRole }: { userId: string; currentRole: string }) {
  const router = useRouter();
  const [role, setRole] = useState(currentRole);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = async (nextRole: string) => {
    setRole(nextRole);
    setError(null);
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nextRole }),
      });
      const result = await response.json() as { error?: string };

      if (!response.ok) {
        setRole(currentRole);
        setError(result.error || 'Unable to update this role.');
        return;
      }

      router.refresh();
    } catch (requestError) {
      setRole(currentRole);
      setError(requestError instanceof Error ? requestError.message : 'Unable to reach the server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <select
        aria-label="User role"
        value={role}
        disabled={loading}
        onChange={e => handleChange(e.target.value)}
        className={`text-xs font-bold px-2 py-1 rounded border-0 ${
          role === 'admin' ? 'bg-purple-100 text-purple-800' :
          role === 'security' ? 'bg-red-100 text-red-800' :
          role === 'caretaker' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
        }`}
      >
        <option value="student">Student</option>
        <option value="tenant">Lecturer / other renter</option>
        <option value="caretaker">Caretaker / landlord</option>
        <option value="security">Security</option>
        <option value="admin">Admin</option>
      </select>
      {error && <p role="alert" className="mt-1 max-w-48 text-xs text-rose-700">{error}</p>}
    </div>
  );
}