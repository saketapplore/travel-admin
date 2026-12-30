import React, { useEffect, useState } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { policyService } from '../../../services/policyService';
import { useAuth } from '../../../context/AuthContext';

const TABS = [
  { type: 'privacy', label: 'Privacy Policy', url: 'travelrumours.com/privacy' },
  { type: 'terms', label: 'Terms & Conditions', url: 'travelrumours.com/terms' }
];

// Quill writes bullet lists as <ol><li data-list="bullet">; turn them into plain
// <ul><li> so the app and website render them correctly.
const cleanHtml = (html) => {
  if (!html || html === '<p><br></p>') return '';
  const doc = new DOMParser().parseFromString(`<div id="root">${html}</div>`, 'text/html');
  const root = doc.getElementById('root');
  root.querySelectorAll('.ql-ui').forEach((el) => el.remove());
  root.querySelectorAll('ol').forEach((ol) => {
    const bullet = ol.querySelector(':scope > li[data-list="bullet"]');
    if (bullet) {
      const ul = doc.createElement('ul');
      ul.innerHTML = ol.innerHTML;
      ol.replaceWith(ul);
    }
  });
  root.querySelectorAll('li[data-list]').forEach((li) => li.removeAttribute('data-list'));
  return root.innerHTML;
};

const MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link'],
    ['clean']
  ]
};
const FORMATS = ['header', 'bold', 'italic', 'underline', 'list', 'link'];

const Policies = () => {
  const { canAccess } = useAuth();
  const canEdit = typeof canAccess === 'function' ? canAccess('faqs', 'edit') : true;

  const [active, setActive] = useState('privacy');
  const [docs, setDocs] = useState({
    privacy: { title: 'Privacy Policy', content: '' },
    terms: { title: 'Terms & Conditions', content: '' }
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { ok, text }

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await policyService.getAll();
        const list = res?.data?.data || [];
        setDocs((prev) => {
          const next = { ...prev };
          list.forEach((p) => {
            next[p.type] = { title: p.title || prev[p.type]?.title, content: p.content || '' };
          });
          return next;
        });
      } catch (e) {
        setMessage({ ok: false, text: e.response?.data?.message || 'Failed to load policies' });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const current = docs[active];
  const tab = TABS.find((t) => t.type === active);

  const update = (patch) => setDocs((d) => ({ ...d, [active]: { ...d[active], ...patch } }));

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await policyService.save(active, { title: current.title, content: cleanHtml(current.content) });
      setMessage({ ok: true, text: `${tab.label} saved. It is now live in the app and on the website.` });
    } catch (e) {
      setMessage({ ok: false, text: e.response?.data?.message || 'Failed to save' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-4">
        <h1 className="text-2xl font-semibold text-gray-900">Policies</h1>
        <p className="text-sm text-gray-500">
          Write the page below. It shows in the mobile app (Menu) and on the website.
        </p>
      </div>

      <div className="flex gap-2 mb-4">
        {TABS.map((t) => (
          <button
            key={t.type}
            onClick={() => {
              setActive(t.type);
              setMessage(null);
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium border ${
              active === t.type
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              value={current.title}
              disabled={!canEdit}
              onChange={(e) => update({ title: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-4"
            />

            <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
            <div className="bg-white [&_.ql-editor]:min-h-[420px] [&_.ql-editor]:text-base">
              <ReactQuill
                key={active}
                theme="snow"
                value={current.content}
                onChange={(value) => update({ content: value })}
                readOnly={!canEdit}
                modules={MODULES}
                formats={FORMATS}
                placeholder="Write the page here..."
              />
            </div>

            <p className="text-xs text-gray-500 mt-2">
              Live at <span className="font-medium">{tab.url}</span> and in the app menu.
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

export default Policies;
