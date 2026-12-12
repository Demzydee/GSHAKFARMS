import { useParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { contentSchemas } from '../../content/editors';
import type { ContentKey } from '../../content/types';
import { api, useContentSection, useSave } from '../api';
import { SchemaForm } from '../form/SchemaForm';
import { Loading, PageHead, SaveBar, useDraft } from './common';

const META: Record<ContentKey, { title: string; intro: string; preview: string }> = {
  home: { title: 'Home page', intro: 'The hero slides, the deal card and every section on the home page. Reorder with the arrows, and hide a section with the eye.', preview: '/' },
  header: { title: 'Header & menu', intro: 'The search box and the links in the main menu. The Categories menu lists your categories automatically.', preview: '/' },
  footer: { title: 'Footer', intro: 'The dark band at the bottom of every page.', preview: '/' },
  settings: { title: 'Store settings', intro: 'Announcement bar, contact details, delivery cities, delivery fees and payment methods.', preview: '/' },
  about: { title: 'About page', intro: 'Your farm story. Mix text sections and photo rows in any order.', preview: '/about' },
  faq: { title: 'FAQ', intro: 'Questions and answers on the FAQ page. The first few also appear on the home page.', preview: '/faq' },
  contact: { title: 'Contact page', intro: 'Headings and messages on the contact page. Phone, email and address are in Store settings.', preview: '/contact' },
  policies: { title: 'Policies', intro: 'Each policy is its own page. Link to new ones from the Footer.', preview: '/policies/delivery' },
};

export function ContentEditor() {
  const key = useParams().key as ContentKey;
  const meta = META[key];
  const { data, isPending, error } = useContentSection(key);
  const { draft, setDraft, dirty, reset } = useDraft(data as Record<string, unknown> | undefined);
  const save = useSave((v: unknown) => api(`/content/${key}`, { method: 'PUT', json: v }), ['admin', 'content', key]);
  if (!meta) return <p>Unknown section.</p>;

  const onSave = () => save.mutate(draft, {
    onSuccess: () => toast.success(`${meta.title} saved`, { description: 'The change is live on the website.' }),
  });

  return (
    <>
      <PageHead title={meta.title} intro={meta.intro}
        actions={<a className="btn btn-secondary btn-sm" href={meta.preview} target="_blank" rel="noopener">Preview <ExternalLink size={14} /></a>} />
      {isPending ? <Loading /> : error ? <p className="error">{(error as Error).message}</p> : draft && (
        <div className="card ad-form">
          <SchemaForm key={key} schema={contentSchemas[key]} value={draft} onChange={setDraft} />
        </div>
      )}
      <SaveBar dirty={dirty} saving={save.isPending} onSave={onSave} onDiscard={() => { reset(); save.reset(); }} error={save.error?.message} />
    </>
  );
}
