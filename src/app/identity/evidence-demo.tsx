'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EvidenceGrid } from '@/shared/evidence/evidence-grid';
import { EvidencePicker } from '@/shared/evidence/evidence-picker';

/** The picker sends to the mock API; the grid shows two files that open in the viewer or a new tab. */
export function EvidenceDemo() {
  const t = useTranslations('identity.evidenceDemo');
  const [ids, setIds] = useState<string[]>([]);
  return (
    <div className="grid gap-4">
      <EvidencePicker
        label={t('picker')}
        purpose="demo"
        value={ids}
        onChange={setIds}
        accept="image/*,video/*,application/pdf"
        maxBytes={10 * 1_048_576}
      />
      <EvidenceGrid
        items={[
          { id: 'demo-video', mediaType: 'video/mp4', label: t('video') },
          { id: 'demo-pdf', mediaType: 'application/pdf', label: t('pdf') },
        ]}
      />
    </div>
  );
}
