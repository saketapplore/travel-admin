import React, { useEffect, useState } from 'react';
import { policyService } from '../../../services/policyService';
import { useAuth } from '../../../context/AuthContext';

const SupportContact = () => {
  const { canAccess } = useAuth();
  const canEdit = typeof canAccess === 'function' ? canAccess('faqs', 'edit') : true;

  const [support, setSupport] = useState({ email: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { ok, text }

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await policyService.getSupport();
        setSupport({ email: res?.data?.data?.email || '', phone: res?.data?.data?.phone || '' });
      } catch (e) {
        setMessage({ ok: false, text: e.response?.data?.message || 'Failed to load support contact' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await policyService.saveSupport(support);
      setMessage({ ok: true, text: 'Support contact saved. The app Helpdesk now shows it.' });
    } catch (e) {
      setMessage({ ok: false, text: e.response?.data?.message || 'Failed to save' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-gray-900">Support</h1>
        <p className="text-sm text-gray-500">The email and phone number customers see on the app's Helpdesk screen.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 max-w-xl">
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <>
            <label className="block text-sm font-medium text-gray-700 mb-1">Support email</label>
            <input
              type="email"
              value={support.email}
              disabled={!canEdit}
              onChange={(e) => setSupport((v) => ({ ...v, email: e.target.value }))}
              placeholder="support@travelrumours.com"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-4"
            />
            <label className="block text-sm font-medium text-gray-700 mb-1">Support phone</label>
            <input
              type="tel"
              value={support.phone}
              disabled={!canEdit}
              onChange={(e) => setSupport((v) => ({ ...v, phone: e.target.value }))}
              placeholder="+919876543210"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
            />
            <p className="text-xs text-gray-500 mt-2">
              Include the country code. Leave the phone empty to hide the Call option in the app.
            </p>

            {message && (
              <p className={`text-sm mt-3 ${message.ok ? 'text-green-600' : 'text-red-600'}`}>{message.text}</p>
            )}

            {canEdit && (
              <button
                onClick={handleSave}
                disabled={saving}
                className="mt-4 px-5 py-2 rounded-lg bg-red-600 text-white font-medium disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SupportContact;
