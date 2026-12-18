'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import Button from '@/components/ui/Button';
import OpenCaseModal from './OpenCaseModal';

export default function NewCaseButton({ contactId, variant = 'outline', size = 'sm', pathways = null }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size={size} variant={variant} onClick={() => setOpen(true)}>
        <Plus className="w-4 h-4" /> New case
      </Button>
      <OpenCaseModal key={String(open)} open={open} onClose={() => setOpen(false)} title="New case"
        target={{ contactId }} pathways={pathways}>
        Start a new journey for this client.
      </OpenCaseModal>
    </>
  );
}
