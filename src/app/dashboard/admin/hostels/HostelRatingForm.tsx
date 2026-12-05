'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Hostel } from '@/types';
import { saveHostelRating } from './actions';

type RatingField =
  | 'admin_safety_rating'
  | 'admin_facilities_rating'
  | 'admin_condition_rating'
  | 'admin_value_rating'
  | 'admin_freshness_rating';

const criteria: { field: RatingField; label: string }[] = [
  { field: 'admin_safety_rating', label: 'Safety & security' },
  { field: 'admin_facilities_rating', label: 'Facilities' },
  { field: 'admin_condition_rating', label: 'Condition' },
  { field: 'admin_value_rating', label: 'Price & value' },
  { field: 'admin_freshness_rating', label: 'Listing freshness & availability' },
];

export default function HostelRatingForm({ hostel }: { hostel: Hostel }) {
  const router = useRouter();
  const [ratings, setRatings] = useState<Record<RatingField, string>>({
    admin_safety_rating: String(hostel.admin_safety_rating ?? ''),
    admin_facilities_rating: String(hostel.admin_facilities_rating ?? ''),
    admin_condition_rating: String(hostel.admin_condition_rating ?? ''),
    admin_value_rating: String(hostel.admin_value_rating ?? ''),
    admin_freshness_rating: String(hostel.admin_freshness_rating ?? ''),
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const saveRatings = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (criteria.some(({ field }) => !ratings[field])) {
      setErrorMessage('Rate all five criteria before saving.');
      return;
    }

    setIsSaving(true);
    try {
      const result = await saveHostelRating(hostel.id, {
        admin_safety_rating: Number(ratings.admin_safety_rating),
        admin_facilities_rating: Number(ratings.admin_facilities_rating),
        admin_condition_rating: Number(ratings.admin_condition_rating),
        admin_value_rating: Number(ratings.admin_value_rating),
        admin_freshness_rating: Number(ratings.admin_freshness_rating),
      });

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to save hostel rating.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={saveRatings} className="mt-4 border-t pt-4">
      <p className="text-xs text-slate-600">Rate each criterion from 1 (poor) to 5 (excellent).</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {criteria.map(({ field, label }) => (
          <label key={field} className="text-xs font-medium text-slate-700">
            {label}
            <select
              required
              value={ratings[field]}
              onChange={(event) => setRatings((current) => ({ ...current, [field]: event.target.value }))}
              className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-2 py-2"
            >
              <option value="">Select rating</option>
              {[1, 2, 3, 4, 5].map((rating) => (
                <option key={rating} value={rating}>{rating}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {errorMessage && <p role="alert" className="mt-3 text-xs text-red-700">{errorMessage}</p>}
      <button
        type="submit"
        disabled={isSaving}
        className="mt-3 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {isSaving ? 'Saving…' : 'Save admin rating'}
      </button>
    </form>
  );
}
