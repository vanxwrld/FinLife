import { router } from 'expo-router';

import { Button, FinishHero } from '@/components/FinLifeUI';
import { ScreenShell } from '@/components/ScreenShell';
import { useFinLife } from '@/context/FinLifeContext';

export default function InvitedScreen() {
  const { recipient, group } = useFinLife();

  return (
    <ScreenShell title="Undangan terkirim" showBack>
      <FinishHero
        title="Undangan terkirim"
        subtitle={`Undangan ke ${recipient || 'teman'} untuk ${group.name} telah dikirim ke notifikasi akunnya.`}
      />
      <Button onClick={() => router.replace('/group')}>Kembali ke grup</Button>
      <Button tone="soft" onClick={() => router.replace('/group/invite')}>
        Undang anggota lain
      </Button>
    </ScreenShell>
  );
}
