import { router } from 'expo-router';
import { useState } from 'react';

import {
  Banner,
  Button,
  ErrorAlert,
  Field,
  InputBox,
} from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { useFinLife } from '@/context/FinLifeContext';

export default function CreateGroupScreen() {
  const { createGroup } = useFinLife();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await createGroup(name, description);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace('/group/created');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenShell title="Buat grup" showBack>
      <Banner>Buat grup untuk mencatat urunan bersama.</Banner>

      <Field label="Nama grup">
        <InputBox
          value={name}
          onChangeText={setName}
          placeholder="Kontrakan Cemara"
          maxLength={50}
        />
      </Field>

      <Field label="Deskripsi (opsional)">
        <InputBox
          value={description}
          onChangeText={setDescription}
          placeholder="Untuk apa grup ini?"
          multiline
        />
      </Field>

      <ErrorAlert message={error} />

      <Button disabled={submitting} onClick={handleSubmit}>
        {submitting ? 'Membuat grup...' : 'Buat grup'}
      </Button>
      <Button tone="soft" onClick={() => router.back()}>
        Batal
      </Button>
    </ScreenShell>
  );
}
